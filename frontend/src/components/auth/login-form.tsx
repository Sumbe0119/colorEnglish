"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { motion } from "framer-motion";
import { Eye, EyeOff, AlertCircle, MonitorSmartphone } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { loginSchema, LoginFormValues } from "@/lib/auth-schemas";
import { login, loginReplace, loginWithGoogle } from "@/lib/services";
import { useFinishLogin } from "@/lib/auth-flow";
import { EMAIL_NOT_VERIFIED, SESSION_LIMIT_REACHED, SessionLimitError } from "@/types/auth";
import { DeviceSessionList } from "@/components/auth/device-session-list";
import { GOOGLE_SIGN_IN_ENABLED, GoogleSignInButton } from "@/components/auth/google-sign-in-button";
import { AuthDivider } from "@/components/auth/auth-divider";

function ErrorBox({ children }: { children: React.ReactNode }) {
  return (
    <div role="alert" className="flex items-start gap-2 rounded-2xl border-2 border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
      <span>{children}</span>
    </div>
  );
}

export function LoginForm() {
  const router = useRouter();
  const finishLogin = useFinishLogin();
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [googleBusy, setGoogleBusy] = useState(false);
  // Төхөөрөмжийн лимит дүүрсэн — хэрэглэгч аль төхөөрөмжөөс гарахаа сонгоно (и-мэйл ба Google хоёуланд)
  const [limitError, setLimitError] = useState<SessionLimitError | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [replacing, setReplacing] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({ resolver: zodResolver(loginSchema) });

  /** login / Google хоёрын нийтлэг алдааны боловсруулалт. true буцаавал шийдэгдсэн. */
  const handleAuthError = (err: any, email?: string) => {
    const status = err?.response?.status;
    const body = err?.response?.data as { code?: string; email?: string; message?: string } | undefined;
    if (status === 403 && body?.code === EMAIL_NOT_VERIFIED) {
      // Нууц үг зөв, и-мэйл баталгаажаагүй — backend шинэ код илгээсэн.
      router.push(`/verify-email?email=${encodeURIComponent(body.email ?? email ?? "")}`);
      return;
    }
    if (status === 409 && body?.code === SESSION_LIMIT_REACHED) {
      setSelected(new Set());
      setLimitError(body as SessionLimitError);
      return;
    }
    setServerError(body?.message ?? "Нэвтэрч чадсангүй. Интернэт холболтоо шалгаад дахин оролдоно уу.");
  };

  const onSubmit = async (values: LoginFormValues) => {
    setServerError(null);
    try {
      await finishLogin(await login(values.email, values.password));
    } catch (err) {
      handleAuthError(err, values.email);
    }
  };

  const onGoogle = async (credential: string) => {
    setServerError(null);
    setGoogleBusy(true);
    try {
      await finishLogin(await loginWithGoogle(credential));
    } catch (err) {
      handleAuthError(err);
    } finally {
      setGoogleBusy(false);
    }
  };

  const toggle = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const onReplace = async () => {
    if (!limitError) return;
    setReplacing(true);
    setServerError(null);
    try {
      await finishLogin(await loginReplace(limitError.ticket, Array.from(selected)));
    } catch (err: any) {
      const status = err?.response?.status;
      const body = err?.response?.data as SessionLimitError | { message?: string } | undefined;
      if (status === 409 && body && "code" in body && body.code === SESSION_LIMIT_REACHED) {
        // Хангалттай төхөөрөмж хаагаагүй — шинэчлэгдсэн жагсаалт, шинэ ticket
        setSelected(new Set());
        setLimitError(body);
        setServerError(body.message);
      } else if (status === 401) {
        // Ticket-ийн хугацаа дууссан — эхнээс нь
        setLimitError(null);
        setServerError("Хугацаа дууссан байна. Дахин нэвтэрнэ үү.");
      } else {
        setServerError(body?.message ?? "Нэвтэрч чадсангүй. Дахин оролдоно уу.");
      }
    } finally {
      setReplacing(false);
    }
  };

  if (limitError) {
    // Хамгийн багадаа хэдийг хаах хэрэгтэйг тооцно (backend эцсийн шалгалтыг хийнэ)
    const needed = Math.max(1, limitError.sessions.length - limitError.limits.maxDevices + 1);
    return (
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, ease: "easeOut" }}>
        <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-2xl border-2 border-b-4 border-brand/40 bg-brand/10 text-brand">
          <MonitorSmartphone className="h-6 w-6" aria-hidden />
        </div>
        <h1 className="font-display text-2xl font-extrabold text-mist-50">Төхөөрөмжийн лимит дүүрсэн</h1>
        <p className="mt-2 text-sm leading-6 text-mist-300">{limitError.message}</p>
        <p className="mt-1 text-xs text-mist-400">
          Хамгийн ихдээ {limitError.limits.maxDevices} төхөөрөмж · дор хаяж {needed} төхөөрөмжөөс гарна
        </p>

        {serverError && (
          <div className="mt-4">
            <ErrorBox>{serverError}</ErrorBox>
          </div>
        )}

        <DeviceSessionList className="mt-5" sessions={limitError.sessions} selectedIds={selected} onSelect={toggle} />

        <div className="mt-6 flex flex-col gap-3">
          <Button type="button" variant="chunky" className="w-full" isLoading={replacing} disabled={selected.size < needed} onClick={onReplace}>
            Сонгосноос гараад нэвтрэх
          </Button>
          <Button
            type="button"
            variant="chunky-ghost"
            className="w-full"
            disabled={replacing}
            onClick={() => {
              setLimitError(null);
              setServerError(null);
            }}
          >
            Болих
          </Button>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, ease: "easeOut" }}>
      <h1 className="font-display text-3xl font-extrabold text-mist-50">Тавтай морил</h1>
      <p className="mt-2 text-pretty text-mist-300">Сурах замаа үргэлжлүүлэхийн тулд нэвтэрнэ үү.</p>

      <div className="mt-7 space-y-5">
        {serverError && <ErrorBox>{serverError}</ErrorBox>}

        {GOOGLE_SIGN_IN_ENABLED && (
          <>
            <GoogleSignInButton onCredential={onGoogle} text="signin_with" disabled={googleBusy} />
            <AuthDivider label="эсвэл и-мэйлээр" />
          </>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <Input
            label="И-мэйл"
            type="email"
            inputMode="email"
            placeholder="name@example.com"
            autoComplete="email"
            error={errors.email?.message}
            className="rounded-2xl border-2"
            {...register("email")}
          />

          <div>
            <div className="relative">
              <Input
                label="Нууц үг"
                type={showPassword ? "text" : "password"}
                placeholder="••••••••"
                autoComplete="current-password"
                error={errors.password?.message}
                className="rounded-2xl border-2 pr-12"
                {...register("password")}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-2 top-[30px] flex h-10 w-10 items-center justify-center rounded-xl text-mist-400 hover:text-mist-50"
                aria-label={showPassword ? "Нууц үг нуух" : "Нууц үг харуулах"}
                aria-pressed={showPassword}
              >
                {showPassword ? <EyeOff className="h-4 w-4" aria-hidden /> : <Eye className="h-4 w-4" aria-hidden />}
              </button>
            </div>
            <div className="mt-2 flex justify-end">
              <Link href="/forgot-password" className="text-sm font-bold text-brand hover:text-brand-hover">
                Нууц үгээ мартсан уу?
              </Link>
            </div>
          </div>

          <Button type="submit" variant="chunky" isLoading={isSubmitting} className="w-full">
            Нэвтрэх
          </Button>
        </form>
      </div>
    </motion.div>
  );
}
