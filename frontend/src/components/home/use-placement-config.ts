"use client";

import { useEffect, useState } from "react";
import { getPlacementConfig, type PlacementConfig } from "@/lib/placement-services";

/** Нүүр хуудсын hero болон тестийн хэсэг нэг л хүсэлт хуваалцана */
let configPromise: Promise<PlacementConfig> | null = null;

function loadConfig() {
  if (!configPromise) {
    configPromise = getPlacementConfig().catch((err) => {
      configPromise = null; // дараагийн mount дээр дахин оролдоно
      throw err;
    });
  }
  return configPromise;
}

/** Түвшин тогтоох тестийн тохиргоо (үнэ, асуултын тоо, хугацаа) — admin-аас өөрчлөгддөг тул хатуу бичихгүй */
export function usePlacementConfig() {
  const [config, setConfig] = useState<PlacementConfig | null>(null);

  useEffect(() => {
    let cancelled = false;
    loadConfig()
      .then((c) => {
        if (!cancelled) setConfig(c);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  return config;
}
