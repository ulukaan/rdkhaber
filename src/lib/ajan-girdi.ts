// Ajan API'sinin saf kontrolleri (bağımlılıksız; tek başına test edilebilir).
import { createHash, timingSafeEqual } from "node:crypto";

export const AJAN_IMZA = "Haber Masası";

function esitMi(a: string, b: string) {
  const ozet = (s: string) => createHash("sha256").update(s).digest();
  return timingSafeEqual(ozet(a), ozet(b));
}

/** Ajan anahtarı en az 24 karakter olmalı ve yönetici anahtarından farklı olmalı. */
export function ajanYetkiliMi(
  header: string | null,
  ajanAnahtari: string | undefined,
  yoneticiAnahtari: string | undefined,
) {
  const beklenen = ajanAnahtari?.trim() ?? "";
  if (beklenen.length < 24 || beklenen === yoneticiAnahtari?.trim()) return false;
  const gelen = (header ?? "").trim().replace(/^bearer\s+/i, "");
  return gelen !== "" && esitMi(gelen, beklenen);
}

export type AjanHaber = {
  title: string;
  summary: string;
  content: string;
  categorySlug: string;
  sourceName: string;
  sourceUrl: string;
  tags: string[];
};

function metin(govde: Record<string, unknown>, alan: string, enFazla: number) {
  const deger = govde[alan];
  if (typeof deger !== "string" || !deger.trim()) throw new Error(`'${alan}' zorunludur.`);
  if (deger.trim().length > enFazla) throw new Error(`'${alan}' en fazla ${enFazla} karakter olabilir.`);
  return deger.trim();
}

/** Yalnızca izin verilen alanları alır; status, manşet, tarih, yazar gibi alanlar yok sayılır. */
export function ajanHaberiAyikla(ham: unknown): AjanHaber {
  if (!ham || typeof ham !== "object" || Array.isArray(ham)) throw new Error("Geçersiz gövde.");
  const govde = ham as Record<string, unknown>;

  const sourceUrl = metin(govde, "sourceUrl", 190);
  let adres: URL;
  try {
    adres = new URL(sourceUrl);
  } catch {
    throw new Error("'sourceUrl' geçerli bir adres olmalı.");
  }
  if (adres.protocol !== "https:" && adres.protocol !== "http:") {
    throw new Error("'sourceUrl' http veya https olmalı.");
  }

  const tags = Array.isArray(govde.tags)
    ? govde.tags
        .filter((t): t is string => typeof t === "string")
        .map((t) => t.trim().slice(0, 40))
        .filter(Boolean)
        .slice(0, 8)
    : [];

  return {
    title: metin(govde, "title", 160),
    summary: metin(govde, "summary", 400),
    content: metin(govde, "content", 30_000),
    categorySlug: metin(govde, "categorySlug", 80),
    sourceName: metin(govde, "sourceName", 120),
    sourceUrl,
    tags,
  };
}
