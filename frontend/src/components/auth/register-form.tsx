"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { motion } from "framer-motion";
import { Eye, EyeOff, AlertCircle, Check } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { registerSchema, RegisterFormValues } from "@/lib/auth-schemas";
import { loginWithGoogle, register as registerUser } from "@/lib/services";
import { getApiErrorMessage } from "@/lib/api-error";
import { useFinishLogin } from "@/lib/auth-flow";
import { safeNextPath } from "@/lib/safe-next";
import { SESSION_LIMIT_REACHED } from "@/types/auth";
import { GOOGLE_SIGN_IN_ENABLED, GoogleSignInButton } from "@/components/auth/google-sign-in-button";
import { AuthDivider } from "@/components/auth/auth-divider";

type RegisterFormProps = {
  /** Өгвөл /verify-email руу шилжихгүй — onboarding дотор кодыг шууд баталгаажуулна */
  onRegistered?: (email: string) => void;
  title?: string;
  subtitle?: string;
};

export function RegisterForm({
  onRegistered,
  title = "Бүртгэл үүсгэх",
  subtitle = "2 минутын дотор бүртгүүлээд, өөрт тохирсон хичээлээ олоорой.",
}: RegisterFormProps = {}) {
  const router = useRouter();
  const finishLogin = useFinishLogin();
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<React.ReactNode | null>(null);
  const [googleBusy, setGoogleBusy] = useState(false);
  // Onboarding доторх хувилбар нь и-мэйлийн кодоор баталгаажуулдаг урсгалтай тул Google-г зөвхөн /register хуудсанд
  const showGoogle = GOOGLE_SIGN_IN_ENABLED && !onRegistered;

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({ resolver: zodResolver(registerSchema) });

  const password = watch("password") ?? "";
  const checks = [
    { label: "Доод тал нь 8 тэмдэгт", valid: password.length >= 8 },
    { label: "Том ба жижиг үсэг", valid: /(?=.*[a-z])(?=.*[A-Z])/.test(password) },
    { label: "Дор хаяж 1 тоо", valid: /\d/.test(password) },
  ];

  const onSubmit = async (values: RegisterFormValues) => {
    setServerError(null);
    try {
      const data = await registerUser(values.firstName, values.email, values.password);
      // Token ирэхгүй — и-мэйлээр ирсэн кодыг баталгаажуулах хуудас руу.
      if (onRegistered) onRegistered(data.email);
      else {
        // ?next= (жишээ нь VIP авах → /billing)-ийг баталгаажуулалтын хуудсаар дамжуулна
        const next = safeNextPath(new URLSearchParams(window.location.search).get("next"));
        router.push(`/verify-email?email=${encodeURIComponent(data.email)}${next ? `&next=${encodeURIComponent(next)}` : ""}`);
      }
    } catch (err) {
      setServerError(getApiErrorMessage(err, "Бүртгүүлж чадсангүй. Интернэт холболтоо шалгаад дахин оролдоно уу."));
    }
  };

  const onGoogle = async (credential: string) => {
    setServerError(null);
    setGoogleBusy(true);
    try {
      await finishLogin(await loginWithGoogle(credential));
    } catch (err: any) {
      if (err?.response?.status === 409 && err?.response?.data?.code === SESSION_LIMIT_REACHED) {
        // Төхөөрөмж сонгох дэлгэц нэвтрэх хуудсанд бий
        setServerError(
          <>
            Энэ бүртгэлээр нэвтэрсэн төхөөрөмжийн лимит дүүрсэн байна.{" "}
            <Link href="/login" className="font-bold underline">
              Нэвтрэх хуудаснаас
            </Link>{" "}
            үргэлжлүүлнэ үү.
          </>,
        );
      } else {
        setServerError(getApiErrorMessage(err, "Google-ээр бүртгүүлж чадсангүй. Дахин оролдоно уу."));
      }
    } finally {
      setGoogleBusy(false);
    }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, ease: "easeOut" }}>
      <h1 className="font-display text-3xl font-extrabold text-mist-50">{title}</h1>
      <p className="mt-2 text-pretty text-mist-300">{subtitle}</p>

      <div className="mt-7 space-y-5">
        {serverError && (
          <div role="alert" className="flex items-start gap-2 rounded-2xl border-2 border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            <span>{serverError}</span>
          </div>
        )}

        {showGoogle && (
          <>
            <GoogleSignInButton onCredential={onGoogle} text="signup_with" disabled={googleBusy} />
            <AuthDivider label="эсвэл и-мэйлээр" />
          </>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <Input
            label="Нэр"
            type="text"
            placeholder="Болд"
            autoComplete="given-name"
            error={errors.firstName?.message}
            className="rounded-2xl border-2"
            {...register("firstName")}
          />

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

          <div className="relative">
            <Input
              label="Нууц үг"
              type={showPassword ? "text" : "password"}
              placeholder="••••••••"
              autoComplete="new-password"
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

          {/* Шаардлагыг бичихээс өмнө харуулна — биелсэн нь ногоон */}
          <ul className="flex flex-wrap gap-2" aria-label="Нууц үгийн шаардлага">
            {checks.map((c) => (
              <li
                key={c.label}
                className={`flex items-center gap-1 rounded-full border-2 px-2.5 py-1 text-xs font-bold ${
                  c.valid ? "border-success/40 bg-success/10 text-success" : "border-ink-700 text-mist-400"
                }`}
              >
                {c.valid && <Check className="h-3 w-3" aria-hidden />}
                {c.label}
                <span className="sr-only">{c.valid ? " — биелсэн" : " — биелээгүй"}</span>
              </li>
            ))}
          </ul>

          <Input
            label="Нууц үг давтах"
            type={showPassword ? "text" : "password"}
            placeholder="••••••••"
            autoComplete="new-password"
            error={errors.confirmPassword?.message}
            className="rounded-2xl border-2"
            {...register("confirmPassword")}
          />

          <Button type="submit" variant="chunky" isLoading={isSubmitting} className="w-full">
            Бүртгүүлэх
          </Button>
        </form>
      </div>
    </motion.div>
  );
}
