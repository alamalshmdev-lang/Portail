import { RequestHandler } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { createClient } from "@supabase/supabase-js";

function getSupabaseAdminClient() {
  const supabaseUrl = process.env.SUPABASE_URL || "";
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || "";

  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error("Missing Supabase admin credentials for document storage.");
  }

  return createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

const DOCUMENTS_BUCKET = "reports-pdfs";

function normalizeIdentifier(value: unknown): string {
  return typeof value === "string" ? value.replace(/\s+/g, "") : "";
}

function decodeDataUrl(value: unknown, expectedMimeType: string) {
  if (typeof value !== "string") {
    throw new Error("Invalid document data.");
  }

  const [header, base64] = value.split(",", 2);
  if (!header?.startsWith(`data:${expectedMimeType}`) || !header.includes(";base64") || !base64) {
    throw new Error(`Expected a ${expectedMimeType} data URL.`);
  }

  return Buffer.from(base64, "base64");
}

async function ensureDocumentsBucket(adminClient: ReturnType<typeof getSupabaseAdminClient>) {
  const { data: bucket, error: bucketError } = await adminClient.storage.getBucket(DOCUMENTS_BUCKET);
  if (bucket) return;

  if (bucketError && bucketError.statusCode !== "404") {
    throw bucketError;
  }

  const { error: createError } = await adminClient.storage.createBucket(DOCUMENTS_BUCKET, {
    public: true,
  });
  if (createError && createError.statusCode !== "409") {
    throw createError;
  }
}

/**
 * Register a new user
 * Inserts user data into Supabase users table
 */
export const handleRegister: RequestHandler = async (req, res) => {
  try {
    const {
      first_name,
      last_name,
      birth_date,
      gender,
      user_phone,
      patrol_id,
      role_id,
      is_high_patrol,
      guardian_first_name,
      guardian_last_name,
      guardian_relationship,
      guardian_relationship_other,
      guardian_cin,
      father_phone,
      mother_phone,
      home_phone,
      additional_info,
      password,
    } = req.body;

    const normalizedFirstName = normalizeIdentifier(first_name);
    const normalizedLastName = normalizeIdentifier(last_name);
    const normalizedUserPhone = normalizeIdentifier(user_phone);

    // Validate required fields
    if (
      !normalizedFirstName ||
      !normalizedLastName ||
      !birth_date ||
      !gender ||
      !normalizedUserPhone ||
      !patrol_id ||
      !role_id ||
      !password
    ) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    // Insert into users table
    const { data, error } = await getSupabaseAdminClient()
      .from("users")
      .insert([
        {
          first_name: normalizedFirstName,
          last_name: normalizedLastName,
          birth_date,
          gender,
          user_phone: normalizedUserPhone,
          patrol_id,
          role_id,
          is_high_patrol: is_high_patrol || false,
          guardian_first_name,
          guardian_last_name,
          guardian_relationship,
          guardian_relationship_other,
          guardian_cin,
          father_phone,
          mother_phone,
          home_phone,
          additional_info,
          password: await bcrypt.hash(password, 12),
        },
      ])
      .select()
      .single();

    if (error) {
      console.error("Supabase error:", error);
      return res
        .status(400)
        .json({ error: error.message || "Registration failed" });
    }

    // Return user data
    res.json({
      id: data.id,
      generated_id: data.generated_id,
      first_name: data.first_name,
      last_name: data.last_name,
      user_phone: data.user_phone,
      gender: data.gender,
    });
  } catch (error) {
    console.error("Error registering user:", error);
    res.status(500).json({ error: "Server error" });
  }
};

/**
 * Login user
 * Validates first_name, last_name, generated_id, and password against Supabase users table
 */
export const handleLogin: RequestHandler = async (req, res) => {
  try {
    const { first_name, last_name, generated_id, password } = req.body;
    const normalizedFirstName = normalizeIdentifier(first_name);
    const normalizedLastName = normalizeIdentifier(last_name);
    const normalizedGeneratedId = normalizeIdentifier(generated_id);

    // Validate required fields
    if (!normalizedFirstName || !normalizedLastName || !normalizedGeneratedId || !password) {
      return res.status(400).json({
        error: "First name, last name, ID, and password are required"
      });
    }

    // Compare normalized values so legacy rows containing accidental spaces remain usable.
    const { data: candidates, error } = await getSupabaseAdminClient()
      .from("users")
      .select("id, generated_id, first_name, last_name, user_phone, gender, password");

    const data = candidates?.find((candidate) =>
      normalizeIdentifier(candidate.first_name) === normalizedFirstName
      && normalizeIdentifier(candidate.last_name) === normalizedLastName
      && normalizeIdentifier(candidate.generated_id) === normalizedGeneratedId
    );

    if (error || !data) {
      console.error("Login error - user not found:", error);
      return res.status(401).json({
        error: "بيانات الدخول غير صحيحة - تأكد من الاسم ورقم العضو"
      });
    }

    const isHashedPassword = typeof data.password === "string" && data.password.startsWith("$2");
    const passwordMatches = isHashedPassword
      ? await bcrypt.compare(password, data.password)
      : password === data.password;

    if (!passwordMatches) {
      return res.status(401).json({
        error: "كلمة المرور غير صحيحة"
      });
    }

    if (!isHashedPassword) {
      await getSupabaseAdminClient()
        .from("users")
        .update({ password: await bcrypt.hash(password, 12) })
        .eq("id", data.id);
    }

    const jwtSecret = process.env.JWT_SECRET;
    if (!jwtSecret) {
      console.error("JWT_SECRET is not configured.");
      return res.status(500).json({ error: "Server configuration error" });
    }

    const token = jwt.sign({ user_id: data.id }, jwtSecret, { expiresIn: "12h" });

    // Return the existing user data plus the short-lived access token.
    res.json({
      id: data.id,
      generated_id: data.generated_id,
      first_name: data.first_name,
      last_name: data.last_name,
      user_phone: data.user_phone,
      gender: data.gender,
      token,
    });
  } catch (error) {
    console.error("Error logging in:", error);
    res.status(500).json({ error: "Server error" });
  }
};

/**
 * Get user profile
 * Returns logged-in user's data
 */
export const handleGetProfile: RequestHandler = async (req, res) => {
  try {
    const normalizedGeneratedId = normalizeIdentifier(req.query.generated_id);

    if (!normalizedGeneratedId) {
      return res.status(400).json({ error: "Generated ID is required" });
    }

    const { data: candidates, error } = await getSupabaseAdminClient()
      .from("users")
      .select("id, generated_id, first_name, last_name, user_phone, gender");

    const data = candidates?.find((candidate) =>
      normalizeIdentifier(candidate.generated_id) === normalizedGeneratedId
    );

    if (error || !data) {
      return res.status(404).json({ error: "User not found" });
    }

    res.json({
      id: data.id,
      generated_id: data.generated_id,
      first_name: data.first_name,
      last_name: data.last_name,
      user_phone: data.user_phone,
      gender: data.gender,
    });
  } catch (error) {
    console.error("Error getting profile:", error);
    res.status(500).json({ error: "Server error" });
  }
};

/**
 * Save PDF and QR code for a user
 * Stores the PDF and QR code data in Supabase
 */
export const handleSavePdfQrCode: RequestHandler = async (req, res) => {
  try {
    const {
      user_id,
      generated_id,
      pdf_url: pdfDataUrl,
      qr_code_url: qrDataUrl,
    } = req.body;

    const normalizedGeneratedId = normalizeIdentifier(generated_id);

    if (!user_id || !normalizedGeneratedId || !pdfDataUrl || !qrDataUrl) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    const adminClient = getSupabaseAdminClient();
    await ensureDocumentsBucket(adminClient);
    const bucket = adminClient.storage.from(DOCUMENTS_BUCKET);
    const pdfPath = `members/${normalizedGeneratedId}/${normalizedGeneratedId}.pdf`;
    const qrPath = `members/${normalizedGeneratedId}/${normalizedGeneratedId}.png`;

    const { error: pdfUploadError } = await bucket.upload(
      pdfPath,
      decodeDataUrl(pdfDataUrl, "application/pdf"),
      { contentType: "application/pdf", upsert: true },
    );

    if (pdfUploadError) {
      console.error("Supabase PDF upload error:", pdfUploadError);
      return res.status(400).json({ error: `Failed to upload PDF: ${pdfUploadError.message}` });
    }

    const { error: qrUploadError } = await bucket.upload(
      qrPath,
      decodeDataUrl(qrDataUrl, "image/png"),
      { contentType: "image/png", upsert: true },
    );

    if (qrUploadError) {
      console.error("Supabase QR upload error:", qrUploadError);
      return res.status(400).json({ error: "Failed to upload QR code" });
    }

    const { data: pdfUrlData } = bucket.getPublicUrl(pdfPath);
    const { data: qrUrlData } = bucket.getPublicUrl(qrPath);

    const { data, error } = await getSupabaseAdminClient()
      .from("users")
      .update({
        pdf_url: pdfUrlData.publicUrl,
        qr_code_url: qrUrlData.publicUrl,
        documents_generated_at: new Date().toISOString(),
      })
      .eq("id", user_id)
      .select()
      .single();

    if (error) {
      console.error("Supabase error:", error);
      return res
        .status(400)
        .json({ error: error.message || "Failed to save documents" });
    }

    res.json({
      success: true,
      message: "PDF and QR code saved successfully",
      user: {
        id: data.id,
        generated_id: data.generated_id,
        pdf_url: data.pdf_url,
        qr_code_url: data.qr_code_url,
      },
    });
  } catch (error) {
    console.error("Error saving PDF/QR code:", error);
    res.status(500).json({ error: "Server error" });
  }
};
