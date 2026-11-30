"use client";

import { MotionConfig } from "framer-motion";

/**
 * globals.css-ийн prefers-reduced-motion дүрэм зөвхөн CSS animation-д үйлчилдэг.
 * framer-motion-ы transform хөдөлгөөнийг хэрэглэгчийн тохиргоогоор унтраана (opacity хэвээр).
 */
export function MotionProvider({ children }: { children: React.ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
