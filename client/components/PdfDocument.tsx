import { forwardRef } from "react";

interface PdfDocumentProps {
  firstName: string;
  lastName: string;
  memberId: string;
  phone: string;
  birthDate?: string;
  gender?: string;
  patrol?: string;
  role?: string;
  guardianFirstName?: string;
  guardianLastName?: string;
  guardianPhone?: string;
  homePhone?: string;
  qrCodeUrl: string;
}

const details = (label: string, value?: string) =>
  value ? (
    <div>
      <p style={{ margin: 0, color: "#64748b", fontSize: "12px" }}>{label}</p>
      <p style={{ margin: "4px 0 0", color: "#0f172a", fontSize: "15px", fontWeight: 700 }}>{value}</p>
    </div>
  ) : null;

export const PdfDocument = forwardRef<HTMLDivElement, PdfDocumentProps>(
  (
    {
      firstName,
      lastName,
      memberId,
      phone,
      birthDate,
      gender,
      patrol,
      role,
      guardianFirstName,
      guardianLastName,
      guardianPhone,
      homePhone,
      qrCodeUrl,
    },
    ref,
  ) => {
    const createdAt = new Intl.DateTimeFormat("ar-MA", {
      year: "numeric",
      month: "long",
      day: "numeric",
    }).format(new Date());

    return (
      <div
        ref={ref}
        dir="rtl"
        style={{
          width: "794px",
          minHeight: "1123px",
          boxSizing: "border-box",
          padding: "48px",
          background: "#f8fafc",
          color: "#0f172a",
          fontFamily: "Arial, Tahoma, sans-serif",
        }}
      >
        <div style={{ height: "8px", background: "linear-gradient(90deg, #b91c1c, #f59e0b, #047857)", borderRadius: "999px", marginBottom: "28px" }} />
        <section style={{ background: "#ffffff", borderRadius: "24px", overflow: "hidden", boxShadow: "0 16px 40px rgba(15, 23, 42, 0.12)" }}>
          <header style={{ padding: "32px 36px", background: "#7f1d1d", color: "#ffffff", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div>
              <p style={{ margin: 0, fontSize: "14px", opacity: 0.82 }}>الكشافة الحسنية صفي</p>
              <h1 style={{ margin: "8px 0 0", fontSize: "30px" }}>بطاقة العضوية</h1>
              <p style={{ margin: "8px 0 0", fontSize: "14px", opacity: 0.82 }}>SHM Safi Maroc</p>
            </div>
            <div style={{ width: "82px", height: "82px", border: "2px solid rgba(255,255,255,0.75)", borderRadius: "50%", display: "grid", placeItems: "center", fontSize: "25px", fontWeight: 800 }}>SHM</div>
          </header>

          <main style={{ padding: "36px" }}>
            <div style={{ display: "flex", gap: "30px", alignItems: "center", paddingBottom: "30px", borderBottom: "1px solid #e2e8f0" }}>
              <div style={{ flex: 1 }}>
                <p style={{ margin: 0, color: "#64748b", fontSize: "14px" }}>العضو</p>
                <h2 style={{ margin: "6px 0 10px", fontSize: "30px", color: "#0f172a" }}>{firstName} {lastName}</h2>
                <span style={{ display: "inline-block", padding: "8px 14px", borderRadius: "999px", background: "#fef2f2", color: "#b91c1c", fontSize: "16px", fontWeight: 800, letterSpacing: "1px" }}>{memberId}</span>
              </div>
              <div style={{ width: "180px", textAlign: "center", padding: "14px", background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "16px" }}>
                <img src={qrCodeUrl} alt="رمز QR للعضو" style={{ width: "142px", height: "142px", display: "block", margin: "0 auto 8px" }} />
                <p style={{ margin: 0, color: "#475569", fontSize: "11px" }}>امسح الرمز للتحقق من العضوية</p>
              </div>
            </div>

            <section style={{ marginTop: "30px" }}>
              <h3 style={{ margin: "0 0 16px", color: "#7f1d1d", fontSize: "18px" }}>المعلومات الشخصية</h3>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px", padding: "24px", background: "#f8fafc", borderRadius: "16px" }}>
                {details("رقم الهاتف", phone)}
                {details("تاريخ الميلاد", birthDate)}
                {details("الجنس", gender === "male" ? "ذكر" : gender === "female" ? "أنثى" : undefined)}
                {details("الفريق", patrol)}
                {details("الدور", role)}
              </div>
            </section>

            {(guardianFirstName || guardianLastName || guardianPhone || homePhone) && (
              <section style={{ marginTop: "24px" }}>
                <h3 style={{ margin: "0 0 16px", color: "#7f1d1d", fontSize: "18px" }}>معلومات الولي</h3>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px", padding: "24px", background: "#fffbeb", borderRadius: "16px" }}>
                  {details("اسم الولي", `${guardianFirstName || ""} ${guardianLastName || ""}`.trim())}
                  {details("هاتف الولي", guardianPhone)}
                  {details("الهاتف الثابت", homePhone)}
                </div>
              </section>
            )}
          </main>

          <footer style={{ padding: "20px 36px", background: "#0f172a", color: "#cbd5e1", fontSize: "12px", display: "flex", justifyContent: "space-between" }}>
            <span>تاريخ الإصدار: {createdAt}</span>
            <span>وثيقة عضوية رسمية</span>
          </footer>
        </section>
      </div>
    );
  },
);

PdfDocument.displayName = "PdfDocument";
