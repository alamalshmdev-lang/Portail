import "dotenv/config";
import express from "express";
import cors from "cors";
import { handleDemo } from "./routes/demo";
import { handleRegister, handleLogin, handleGetProfile, handleSavePdfQrCode } from "./routes/auth";
import { handleConfirmPin, handleGetAttendance, handleVerifyQr } from "./routes/attendance";
import { requireAuth } from "./middleware/requireAuth";

export function createServer() {
  const app = express();

  // Middleware
  app.use(cors());
  app.use(express.json({ limit: "20mb" }));
  app.use(express.urlencoded({ extended: true, limit: "20mb" }));

  // Example API routes
  app.get("/api/ping", (_req, res) => {
    const ping = process.env.PING_MESSAGE ?? "ping";
    res.json({ message: ping });
  });

  app.get("/api/demo", handleDemo);

  // Authentication routes
  app.post("/api/auth/register", handleRegister);
  app.post("/api/auth/login", handleLogin);
  app.get("/api/auth/profile", handleGetProfile);
  app.post("/api/auth/save-documents", handleSavePdfQrCode);

  app.get("/api/attendance", requireAuth, handleGetAttendance);
  app.post("/api/attendance/verify-qr", requireAuth, handleVerifyQr);
  app.post("/api/attendance/confirm-pin", requireAuth, handleConfirmPin);

  return app;
}
