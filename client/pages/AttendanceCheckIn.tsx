import { useEffect, useRef, useState } from "react";
import { AlertCircle, ArrowRight, Camera, CheckCircle2, Home, Loader2, QrCode, ScanLine, XCircle } from "lucide-react";
import { Link } from "react-router-dom";
import Layout from "@/components/Layout";

type CheckInStep = "camera-permission" | "scanning" | "pin-entry" | "success";
type CheckInError = "camera" | "invalid-qr" | "expired-qr" | "used-qr" | "wrong-pin" | "closed-session" | "already-recorded" | "network" | "unknown" | null;

const errorMessages: Record<Exclude<CheckInError, "camera" | null>, string> = {
  "invalid-qr": "رمز QR غير صالح.",
  "expired-qr": "انتهت صلاحية رمز QR. يرجى مسح الرمز الحالي المعروض من طرف القائد.",
  "used-qr": "تم استخدام رمز QR هذا مسبقًا. يرجى مسح الرمز الجديد.",
  "wrong-pin": "رمز PIN غير صحيح. حاول مرة أخرى.",
  "closed-session": "هذه الحصة غير متاحة حاليًا لتسجيل الحضور.",
  "already-recorded": "تم تسجيل حضورك لهذه الحصة مسبقًا.",
  network: "تعذر الاتصال بالخادم. تحقق من اتصالك بالإنترنت ثم حاول مرة أخرى.",
  unknown: "حدث خطأ غير متوقع. يرجى المحاولة مرة أخرى.",
};

const mockSession = { memberName: "عضو الكشافة", sessionName: "الحصة الأسبوعية", date: "2026-03-14" };

export default function AttendanceCheckIn() {
  const [step, setStep] = useState<CheckInStep>("camera-permission");
  const [error, setError] = useState<CheckInError>(null);
  const [pin, setPin] = useState("");
  const [isChecking, setIsChecking] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => () => stopCamera(), []);

  const startCamera = async () => {
    setError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setError("camera");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
      streamRef.current = stream;
      if (videoRef.current) videoRef.current.srcObject = stream;
      setStep("scanning");
    } catch {
      setError("camera");
    }
  };

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
  };

  const continueToPin = () => {
    setIsChecking(true);
    setError(null);
    window.setTimeout(() => {
      stopCamera();
      setIsChecking(false);
      setStep("pin-entry");
    }, 700);
  };

  const submitPin = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!pin.trim() || isSubmitting) return;
    setIsSubmitting(true);
    setError(null);
    await new Promise((resolve) => window.setTimeout(resolve, 800));
    setIsSubmitting(false);
    setStep("success");
  };

  const reset = () => {
    stopCamera();
    setPin("");
    setError(null);
    setStep("camera-permission");
  };

  return (
    <Layout>
      <div className="mx-auto max-w-xl" dir="rtl">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-scout-purple to-red-600 text-white shadow-lg">
            <QrCode size={28} />
          </div>
          <h1 className="text-3xl font-bold text-gray-800">تأكيد الحضور</h1>
          <p className="mt-2 text-gray-600">سجّل حضورك في الحصة بسرعة وأمان</p>
        </div>

        <div className="mb-5 flex items-center justify-center gap-2 text-xs font-bold text-gray-400">
          {(["الكاميرا", "QR", "PIN", "تم"] as const).map((label, index) => <div key={label} className="flex items-center gap-2"><span className={`flex h-7 w-7 items-center justify-center rounded-full ${index <= ["camera-permission", "scanning", "pin-entry", "success"].indexOf(step) ? "bg-scout-purple text-white" : "bg-gray-200"}`}>{index + 1}</span><span className="hidden sm:inline">{label}</span>{index < 3 && <span className="h-px w-5 bg-gray-200" />}</div>)}
        </div>

        <div className="rounded-3xl bg-white p-5 shadow-xl ring-1 ring-purple-100 sm:p-8">
          {error && <ErrorNotice error={error} onDismiss={() => setError(null)} onRetry={reset} />}
          {step === "camera-permission" && <CameraPermission onStart={startCamera} cameraError={error === "camera"} />}
          {step === "scanning" && <Scanner videoRef={videoRef} isChecking={isChecking} onContinue={continueToPin} onExit={reset} />}
          {step === "pin-entry" && <PinEntry pin={pin} setPin={setPin} isSubmitting={isSubmitting} onSubmit={submitPin} onBack={() => { setStep("scanning"); startCamera(); }} />}
          {step === "success" && <SuccessState onReset={reset} />}
        </div>
      </div>
    </Layout>
  );
}

function CameraPermission({ onStart, cameraError }: { onStart: () => void; cameraError: boolean }) {
  return <div className="py-8 text-center"><div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-purple-50 text-scout-purple"><Camera size={38} /></div><h2 className="text-2xl font-bold text-gray-800">تأكيد الحضور</h2><p className="mx-auto mt-3 max-w-md leading-8 text-gray-600">لإثبات حضورك، اسمح للبوابة باستخدام الكاميرا لمسح رمز QR الخاص بالجلسة.</p>{cameraError && <div className="mx-auto mt-5 max-w-md rounded-xl bg-red-50 p-4 text-right text-red-700"><p className="font-bold">تعذر الوصول إلى الكاميرا</p><p className="mt-1 text-sm">يرجى السماح باستخدام الكاميرا من إعدادات المتصفح.</p></div>}<button type="button" onClick={onStart} className="mt-7 w-full rounded-xl bg-gradient-to-l from-red-600 to-scout-purple px-5 py-3.5 font-bold text-white shadow-md transition hover:shadow-lg">السماح باستخدام الكاميرا</button></div>;
}

function Scanner({ videoRef, isChecking, onContinue, onExit }: { videoRef: React.RefObject<HTMLVideoElement>; isChecking: boolean; onContinue: () => void; onExit: () => void }) {
  return <div className="text-center"><h2 className="text-2xl font-bold text-gray-800">مسح رمز QR</h2><p className="mt-2 text-gray-600">وجّه الكاميرا نحو رمز QR المعروض من طرف القائد.</p><div className="relative mx-auto mt-6 aspect-square max-w-sm overflow-hidden rounded-2xl bg-gray-900"><video ref={videoRef} autoPlay playsInline muted className="h-full w-full object-cover" /><div className="pointer-events-none absolute inset-10 rounded-2xl border-2 border-white/90 shadow-[0_0_0_999px_rgba(0,0,0,0.35)]"><div className="absolute inset-x-0 top-1/2 h-0.5 animate-pulse bg-red-500" /></div><div className="absolute bottom-4 inset-x-0 flex items-center justify-center gap-2 text-sm text-white"><ScanLine size={17} /> جارٍ انتظار رمز QR...</div></div><p className="mt-4 text-sm text-gray-500">يتم التحقق من الرمز من طرف الخادم عند ربط النظام.</p><button type="button" onClick={onContinue} disabled={isChecking} className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-scout-purple px-5 py-3.5 font-bold text-white disabled:opacity-70">{isChecking ? <><Loader2 className="animate-spin" size={18} /> جارٍ التحقق من رمز QR...</> : "متابعة بعد قراءة الرمز"}</button><button type="button" onClick={onExit} className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-gray-500 hover:text-gray-800"><XCircle size={17} /> إنهاء المسح</button></div>;
}

function PinEntry({ pin, setPin, isSubmitting, onSubmit, onBack }: { pin: string; setPin: (value: string) => void; isSubmitting: boolean; onSubmit: (event: React.FormEvent) => void; onBack: () => void }) {
  return <form onSubmit={onSubmit} className="py-5"><button type="button" onClick={onBack} className="mb-5 inline-flex items-center gap-1 text-sm font-semibold text-gray-500 hover:text-scout-purple"><ArrowRight size={16} /> العودة للمسح</button><div className="text-center"><div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-purple-50 text-scout-purple"><LockIcon /></div><h2 className="text-2xl font-bold text-gray-800">أدخل رمز التأكيد</h2><p className="mt-3 leading-8 text-gray-600">اطلب رمز التأكيد من القائد ثم أدخله هنا.</p></div><label htmlFor="attendance-pin" className="mt-7 block text-sm font-bold text-gray-700">رمز PIN</label><input id="attendance-pin" value={pin} onChange={(event) => setPin(event.target.value.replace(/\D/g, "").slice(0, 6))} inputMode="numeric" pattern="[0-9]*" autoComplete="one-time-code" placeholder="أدخل الرمز القصير" className="mt-2 w-full rounded-xl border border-gray-200 px-4 py-4 text-center text-2xl tracking-[0.5em] outline-none focus:border-scout-purple focus:ring-2 focus:ring-purple-100" /><button type="submit" disabled={!pin.trim() || isSubmitting} className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-red-600 to-scout-purple px-5 py-3.5 font-bold text-white disabled:cursor-not-allowed disabled:opacity-60">{isSubmitting ? <><Loader2 className="animate-spin" size={18} /> جارٍ تسجيل الحضور...</> : "تأكيد الحضور"}</button></form>;
}

function SuccessState({ onReset }: { onReset: () => void }) {
  return <div className="py-4 text-center"><CheckCircle2 className="mx-auto text-emerald-500" size={72} /><h2 className="mt-5 text-2xl font-bold text-gray-800">تم تسجيل حضورك بنجاح</h2><p className="mt-2 text-gray-600">تم تسجيل حضورك بنجاح.</p><div className="mt-7 space-y-3 rounded-2xl bg-gray-50 p-4 text-right"><InfoRow label="اسم العضو" value={mockSession.memberName} /><InfoRow label="اسم الحصة" value={mockSession.sessionName} /><InfoRow label="تاريخ الحصة" value={mockSession.date} /><InfoRow label="حالة الحضور" value="حاضر" /></div><div className="mt-7 grid gap-3 sm:grid-cols-2"><Link to="/attendance" className="rounded-xl bg-scout-purple px-4 py-3 font-bold text-white">عرض سجل الحضور</Link><Link to="/dashboard" className="inline-flex items-center justify-center gap-2 rounded-xl bg-gray-100 px-4 py-3 font-bold text-gray-700"><Home size={17} /> العودة إلى الرئيسية</Link></div><button type="button" onClick={onReset} className="mt-5 text-sm font-semibold text-gray-500 hover:text-scout-purple">تسجيل حضور لحصة أخرى</button></div>;
}

function InfoRow({ label, value }: { label: string; value: string }) { return <div className="flex items-center justify-between gap-4 border-b border-gray-200 py-2.5 last:border-0"><span className="text-sm text-gray-500">{label}</span><span className="font-bold text-gray-800">{value}</span></div>; }
function LockIcon() { return <span className="text-2xl font-bold">PIN</span>; }
function ErrorNotice({ error, onDismiss, onRetry }: { error: CheckInError; onDismiss: () => void; onRetry: () => void }) { if (!error) return null; const message = error === "camera" ? "يرجى السماح باستخدام الكاميرا من إعدادات المتصفح." : errorMessages[error]; return <div className="mb-5 rounded-xl border border-red-100 bg-red-50 p-4 text-red-700"><div className="flex items-start gap-3"><AlertCircle className="mt-0.5 shrink-0" size={20} /><div className="flex-1"><p className="font-bold">{error === "camera" ? "تعذر الوصول إلى الكاميرا" : "تعذر إكمال العملية"}</p><p className="mt-1 text-sm leading-6">{message}</p></div><button type="button" onClick={onDismiss} aria-label="إغلاق" className="text-red-400 hover:text-red-700"><XCircle size={18} /></button></div>{error !== "camera" && <button type="button" onClick={onRetry} className="mt-3 text-sm font-bold underline">المحاولة مرة أخرى</button>}</div>; }
