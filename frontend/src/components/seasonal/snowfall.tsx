"use client";

import { useEffect, useRef, useState } from "react";
import { useTheme } from "@/components/providers/theme-provider";

type Flake = { x: number; y: number; r: number; vy: number; drift: number; phase: number; alpha: number };

/** Дэлгэцийн өргөнөөр ширхэг тооно — утсан дээр цөөн, хичээл уншихад саад болохгүй сийрэг */
function flakeCount(width: number) {
  return Math.round(Math.min(70, Math.max(24, width / 22)));
}

function makeFlake(w: number, h: number, randomY: boolean): Flake {
  const r = 1 + Math.random() * 2.4;
  return {
    x: Math.random() * w,
    y: randomY ? Math.random() * h : -r * 2,
    r,
    vy: 0.35 + r * 0.22 + Math.random() * 0.3,
    drift: 0.3 + Math.random() * 0.6,
    phase: Math.random() * Math.PI * 2,
    alpha: 0.45 + Math.random() * 0.45,
  };
}

/**
 * Шинэ жилийн цас — бүтэн дэлгэцийн canvas, дарахад саад болохгүй (pointer-events: none).
 * prefers-reduced-motion үед огт гаргахгүй; таб нуугдсан үед зогсоно.
 */
export function Snowfall() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { resolved } = useTheme();
  const [reduced, setReduced] = useState(true);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const onChange = () => setReduced(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    if (reduced) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    // Цагаан дэвсгэр дээр цагаан цас харагдахгүй — цайвар theme-д цэнхэрдүү
    const rgb = resolved === "light" ? "125, 170, 230" : "255, 255, 255";
    let w = 0;
    let h = 0;
    let flakes: Flake[] = [];
    let raf = 0;
    let last = performance.now();

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const target = flakeCount(w);
      if (flakes.length === 0) flakes = Array.from({ length: target }, () => makeFlake(w, h, true));
      else if (flakes.length < target) flakes.push(...Array.from({ length: target - flakes.length }, () => makeFlake(w, h, true)));
      else flakes.length = target;
    };

    const frame = (now: number) => {
      // Таб буцаж ирэхэд үсрэхгүйн тулд алхмыг хязгаарлана (60fps = 1)
      const step = Math.min((now - last) / 16.67, 3);
      last = now;
      ctx.clearRect(0, 0, w, h);
      for (const f of flakes) {
        f.y += f.vy * step;
        f.phase += 0.012 * step;
        f.x += Math.sin(f.phase) * f.drift * 0.5 * step;
        if (f.y - f.r > h) Object.assign(f, makeFlake(w, h, false));
        if (f.x < -5) f.x = w + 5;
        else if (f.x > w + 5) f.x = -5;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${rgb}, ${f.alpha})`;
        ctx.fill();
      }
      raf = requestAnimationFrame(frame);
    };

    const onVisibility = () => {
      cancelAnimationFrame(raf);
      if (document.visibilityState === "visible") {
        last = performance.now();
        raf = requestAnimationFrame(frame);
      }
    };

    resize();
    raf = requestAnimationFrame(frame);
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [reduced, resolved]);

  if (reduced) return null;
  return <canvas ref={canvasRef} aria-hidden className="ce-snowfall pointer-events-none fixed inset-0 z-[45] h-full w-full" />;
}
