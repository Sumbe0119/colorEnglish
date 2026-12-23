export function allowedOrigins(mode?: string, extra = ""): string[] {
  const origins = ["https://colorenglish.mn", "https://www.colorenglish.mn"];
  if (mode === "development" || mode === "test") {
    origins.push("http://localhost:3001", "http://127.0.0.1:3001");
  }
  for (const value of extra
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)) {
    const url = new URL(value);
    if (!["http:", "https:"].includes(url.protocol) || url.origin !== value) {
      throw new Error("Invalid CORS_ORIGINS entry");
    }
    origins.push(value);
  }
  return origins;
}
