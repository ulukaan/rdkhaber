import { createHmac, timingSafeEqual } from "node:crypto";

/** Uzunluk farkını da sızdırmadan sabit zamanlı karşılaştırma. */
export function safeEqual(left: string, right: string) {
  const a = createHmac("sha256", "rdk-safe-equal").update(left).digest();
  const b = createHmac("sha256", "rdk-safe-equal").update(right).digest();
  return timingSafeEqual(a, b);
}

export function readBearerOrRaw(header: string | null) {
  const raw = header?.trim() ?? "";
  if (!raw) return "";
  return raw.toLowerCase().startsWith("bearer ") ? raw.slice(7).trim() : raw;
}
