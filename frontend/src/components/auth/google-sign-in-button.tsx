"use client";

import { useEffect, useRef, useState } from "react";

/** Google Identity Services (GIS) — https://developers.google.com/identity/gsi/web */
type GoogleId = {
  initialize: (opts: {
    client_id: string;
    callback: (res: { credential: string }) => void;
    ux_mode?: "popup" | "redirect";
    auto_select?: boolean;
    cancel_on_tap_outside?: boolean;
  }) => void;
  renderButton: (el: HTMLElement, opts: Record<string, unknown>) => void;
};
declare global {
  interface Window {
    google?: { accounts: { id: GoogleId } };
  }
}

const GIS_SRC = "https://accounts.google.com/gsi/client";
const CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

/** Google товч харагдах эсэх ("эсвэл" тусгаарлагчийг үүнээс хамааруулна) */
export const GOOGLE_SIGN_IN_ENABLED = Boolean(CLIENT_ID);

let gisPromise: Promise<void> | null = null;
function loadGis(): Promise<void> {
  if (window.google?.accounts?.id) return Promise.resolve();
  if (!gisPromise) {
    gisPromise = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = GIS_SRC;
      s.async = true;
      s.onload = () => resolve();
      s.onerror = () => {
        gisPromise = null;
        reject(new Error("GIS load failed"));
      };
      document.head.appendChild(s);
    });
  }
  return gisPromise;
}

/**
 * Google-ийн албан ёсны "Google-ээр үргэлжлүүлэх" товч. NEXT_PUBLIC_GOOGLE_CLIENT_ID тохируулаагүй бол юу ч харуулахгүй.
 * Credential (ID token)-ийг onCredential-д дамжуулна — backend /auth/google шалгана.
 */
export function GoogleSignInButton({
  onCredential,
  text = "continue_with",
  disabled = false,
}: {
  onCredential: (credential: string) => void;
  text?: "signin_with" | "signup_with" | "continue_with";
  disabled?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const callbackRef = useRef(onCredential);
  const [failed, setFailed] = useState(false);
  callbackRef.current = onCredential;

  useEffect(() => {
    if (!CLIENT_ID || !ref.current) return;
    let cancelled = false;
    loadGis()
      .then(() => {
        if (cancelled || !ref.current || !window.google) return;
        window.google.accounts.id.initialize({
          client_id: CLIENT_ID,
          callback: (res) => callbackRef.current(res.credential),
          ux_mode: "popup",
          cancel_on_tap_outside: true,
        });
        const width = Math.min(ref.current.offsetWidth || 384, 400);
        window.google.accounts.id.renderButton(ref.current, {
          type: "standard",
          theme: "outline",
          size: "large",
          shape: "pill",
          text,
          logo_alignment: "center",
          locale: "mn",
          width,
        });
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [text]);

  if (!CLIENT_ID) return null;

  return (
    <div className={disabled ? "pointer-events-none opacity-60" : undefined} aria-busy={disabled}>
      {/* GIS товчийг iframe болгон энд зурна; өндрийг урьдчилан тогтоож layout үсрэхээс сэргийлнэ */}
      <div ref={ref} className="flex min-h-[44px] w-full justify-center" />
      {failed && (
        <p className="mt-2 text-center text-xs text-mist-400">
          Google-ийн товч ачаалагдсангүй. Интернэт холболтоо шалгаад хуудсаа дахин ачаална уу.
        </p>
      )}
    </div>
  );
}
