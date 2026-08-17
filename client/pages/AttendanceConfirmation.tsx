import { useCallback, useEffect, useRef, useState } from "react";
import QrScanner from "qr-scanner";
import { AlertCircle, ArrowRight, CheckCircle2, Home, Loader2, QrCode, ScanLine, XCircle } from "lucide-react";
import { Link } from "react-router-dom";
import Layout from "@/components/Layout";
import { confirmAttendancePin, verifyAttendanceQr, type AttendanceConfirmation as Confirmation } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";

QrScanner.WORKER_PATH = "/qr-scanner-worker.min.js";

type Step = "scanning" | "pin-entry" | "success";

function extractToken(value: string) {
  try {
    const url = new URL(value);
    return url.searchParams.get("t")?.trim() || null;
  } catch {
    return null;
  }
}

function messageFromError(error: unknown) {
  if (error instanceof Error && error.message) return error.message;
  return "تعذر الاتصال بالخادم. تحقق من اتصالك بالإنترنت ثم حاول مرة أخرى.";
}

export default function AttendanceConfirmation() {
  const { user } = useAuth();
  const videoRef = useRef<HTMLVideoElement>(null);
  const scannerRef = useRef<QrScanner | null>(null);
  const scanInProgress = useRef(false);
  const [step, setStep] = useState<Step>("scanning");
  const [token, setToken] = useState<string | null>(null);
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);

  const stopScanner = useCallback(() => {
    scannerRef.current?.stop();
    scannerRef.current?.destroy();
    scannerRef.current = null;
  }, []);

  const handleScan = useCallback(async (value: string) => {
    if (scanInProgress.current) return;
    scanInProgress.current = true;
    stopScanner();
    setIsVerifying(true);
    setError(null);
    const nextToken = extractToken(value);
    if (!nextToken) {
      setIsVerifying(false);
      setError("رمز QR غير صالح.");
      scanInProgress.current = false;
      return;
    }
    try {
      await verifyAttendanceQr(nextToken);
      setToken(nextToken);
      setStep("pin-entry");
    } catch (verificationError) {
      setError(messageFromError(verificationError));
      scanInProgress.current = false;
    } finally {
      setIsVerifying(false);
    }
  }, [stopScanner]);

  const startScanner = useCallback(async () => {
    if (!videoRef.current || scannerRef.current) return;
    setError(null);
    try {
      const scanner = new QrScanner(videoRef.current, (result) => {
        const value = typeof result === "string" ? result : result.data;
        void handleScan(value);
      }, { highlightScanRegion: false, highlightCodeOutline: false });
      scannerRef.current = scanner;
      await scanner.start();
    } catch {
      setError("تعذر الوصول إلى الكاميرا. يرجى السماح باستخدام الكاميرا من إعدادات المتصفح.");
    }
  }, [handleScan]);

  useEffect(() => {
    void startScanner();
    return stopScanner;
  }, [startScanner, stopScanner]);

  const retryScan = () => {
    setStep("scanning");
    setToken(null);
    setPin("");
    setError(null);
    scanInProgress.current = false;
    void startScanner();
  };

  const submitPin = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!token || !pin || isSubmitting) return;
    setIsSubmitting(true);
    setError(null);
    try {
      const result = await confirmAttendancePin(token, pin);
      setConfirmation(result);
      setStep("success");
    } catch (submitError) {
      setError(messageFromError(submitError));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Layout>
      <div className="mx-auto max-w-xl" dir="rtl">
        <header className="mb-6 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-scout-purple to-red-600 text-white shadow-lg"><QrCode size={28} /></div>
          <h1 className="text-3xl font-bold text-gray-800">تأكيد الحضور</h1>
          <p className="mt-2 text-gray-600">امسح رمز الجلسة ثم أدخل رمز PIN الذي يقدمه القائد</p>
        </header>
        <div className="rounded-3xl bg-white p-5 shadow-xl ring-1 ring-purple-100 sm:p-8">
          {error && <ErrorNotice message={error} onRetry={retryScan} />}
          {step === "scanning" && <ScannerView videoRef={videoRef} isVerifying={isVerifying} onRetry={retryScan} />}
          {step === "pin-entry" && <PinView pin={pin} setPin={setPin} isSubmitting={isSubmitting} onSubmit={submitPin} onBack={retryScan} />}
          {step === "success" && <SuccessView confirmation={confirmation} memberName={user ? `${user.first_name} ${user.last_name}` : "عضو الكشافة"} />}
        </div>
      </div>
    </Layout>
  );
}

function ScannerView({ videoRef, isVerifying, onRetry }: { videoRef: React.RefObject<HTMLVideoElement>; isVerifying: boolean; onRetry: () => void }) {
  return <div className="text-center"><h2 className="text-2xl font-bold text-gray-800">مسح رمز QR</h2><p className="mt-2 text-gray-600">وجّه الكاميرا نحو رمز QR المعروض من طرف القائد.</p><div className="relative mx-auto mt-6 aspect-square max-w-sm overflow-hidden rounded-2xl bg-gray-900"><video ref={videoRef} autoPlay playsInline muted className="h-full w-full object-cover" /><div className="pointer-events-none absolute inset-10 rounded-2xl border-2 border-white/90 shadow-[0_0_0_999px_rgba(0,0,0,0.35)]"><div className="absolute inset-x-0 top-1/2 h-0.5 animate-pulse bg-red-500" /></div><div className="absolute inset-x-0 bottom-4 flex items-center justify-center gap-2 text-sm text-white">{isVerifying ? <><Loader2 size={17} className="animate-spin" /> جارٍ التحقق من رمز QR...</> : <><ScanLine size={17} /> جارٍ البحث عن رمز QR...</>}</div></div><button type="button" onClick={onRetry} className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-gray-500 hover:text-scout-purple"><XCircle size={17} /> إعادة تشغيل الكاميرا</button></div>;
}

function PinView({ pin, setPin, isSubmitting, onSubmit, onBack }: { pin: string; setPin: (value: string) => void; isSubmitting: boolean; onSubmit: (event: React.FormEvent) => void; onBack: () => void }) {
  return <form onSubmit={onSubmit} className="py-5"><button type="button" onClick={onBack} className="mb-5 inline-flex items-center gap-1 text-sm font-semibold text-gray-500 hover:text-scout-purple"><ArrowRight size={16} /> العودة لمسح QR</button><div className="text-center"><CheckCircle2 className="mx-auto text-emerald-500" size={54} /><h2 className="mt-4 text-2xl font-bold text-gray-800">أدخل رمز PIN</h2><p className="mt-3 leading-8 text-gray-600">تم قبول رمز QR. اطلب رمز التأكيد من القائد ثم أدخله هنا.</p></div><label htmlFor="attendance-pin" className="mt-7 block text-sm font-bold text-gray-700">رمز PIN</label><input id="attendance-pin" value={pin} onChange={(event) => setPin(event.target.value.replace(/\D/g, "").slice(0, 8))} inputMode="numeric" pattern="[0-9]*" autoComplete="one-time-code" placeholder="أدخل الرمز القصير" className="mt-2 w-full rounded-xl border border-gray-200 px-4 py-4 text-center text-2xl tracking-[0.5em] outline-none focus:border-scout-purple focus:ring-2 focus:ring-purple-100" /><button type="submit" disabled={!pin || isSubmitting} className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-red-600 to-scout-purple px-5 py-3.5 font-bold text-white disabled:cursor-not-allowed disabled:opacity-60">{isSubmitting ? <><Loader2 className="animate-spin" size={18} /> جارٍ تسجيل الحضور...</> : "تأكيد الحضور"}</button></form>;
}

function SuccessView({ confirmation, memberName }: { confirmation: Confirmation | null; memberName: string }) {
  return <div className="py-4 text-center"><CheckCircle2 className="mx-auto text-emerald-500" size={72} /><h2 className="mt-5 text-2xl font-bold text-gray-800">تم تسجيل حضورك بنجاح</h2><p className="mt-2 text-gray-600">تم تسجيل حضورك بنجاح.</p><div className="mt-7 space-y-3 rounded-2xl bg-gray-50 p-4 text-right"><InfoRow label="اسم العضو" value={memberName} /><InfoRow label="اسم الحصة" value={confirmation?.session.title || "الحصة"} /><InfoRow label="تاريخ الحصة" value={confirmation?.session.date || ""} /><InfoRow label="حالة الحضور" value="حاضر" /></div><div className="mt-7 grid gap-3 sm:grid-cols-2"><Link to="/attendance" className="rounded-xl bg-scout-purple px-4 py-3 font-bold text-white">عرض سجل الحضور</Link><Link to="/dashboard" className="inline-flex items-center justify-center gap-2 rounded-xl bg-gray-100 px-4 py-3 font-bold text-gray-700"><Home size={17} /> العودة إلى الرئيسية</Link></div></div>;
}

function InfoRow({ label, value }: { label: string; value: string }) { return <div className="flex items-center justify-between gap-4 border-b border-gray-200 py-2.5 last:border-0"><span className="text-sm text-gray-500">{label}</span><span className="font-bold text-gray-800">{value}</span></div>; }
function ErrorNotice({ message, onRetry }: { message: string; onRetry: () => void }) { return <div className="mb-5 rounded-xl border border-red-100 bg-red-50 p-4 text-red-700"><div className="flex items-start gap-3"><AlertCircle className="mt-0.5 shrink-0" size={20} /><p className="flex-1 text-sm font-bold leading-6">{message}</p></div><button type="button" onClick={onRetry} className="mt-3 text-sm font-bold underline">إعادة المحاولة</button></div>; }
