// Ajan API'sinin saf kontrolleri (bağımlılıksız; tek başına test edilebilir).
import { createHash, timingSafeEqual } from "node:crypto";

export const AJAN_IMZA = "Haber Masası";

function esitMi(a: string, b: string) {
  const ozet = (s: string) => createHash("sha256").update(s).digest();
  return timingSafeEqual(ozet(a), ozet(b));
}

/** Ajan anahtarı en az 24 karakter olmalı ve daha yetkili anahtarların hiçbiriyle aynı olmamalı. */
export function ajanYetkiliMi(
  header: string | null,
  ajanAnahtari: string | undefined,
  ...digerAnahtarlar: (string | undefined)[]
) {
  const beklenen = ajanAnahtari?.trim() ?? "";
  if (beklenen.length < 24 || digerAnahtarlar.some((a) => a?.trim() === beklenen)) return false;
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

/** Düz metni paragraflara çevirir; HTML gelirse dokunmaz (temizlik kayıt sırasında yapılır). */
export function icerigiHtmlYap(icerik: string) {
  if (/<\/?[a-z][^>]*>/i.test(icerik)) return icerik;
  return icerik
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .split(/(?:\r?\n[ \t]*){2,}/)
    .map((p) => p.trim().replace(/\r?\n/g, "<br />"))
    .filter(Boolean)
    .map((p) => `<p>${p}</p>`)
    .join("");
}

/** Etiketler virgülle birleşip 191 karakterlik seoKeywords sütununa da yazılır; sığmayanlar atılır. */
function etiketleriAyikla(ham: unknown) {
  if (!Array.isArray(ham)) return [];
  const sonuc: string[] = [];
  for (const deger of ham) {
    if (typeof deger !== "string") continue;
    const etiket = deger.trim().slice(0, 40).trim();
    if (!etiket || sonuc.includes(etiket)) continue;
    if (sonuc.length === 8 || [...sonuc, etiket].join(", ").length > 191) break;
    sonuc.push(etiket);
  }
  return sonuc;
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

  return {
    title: metin(govde, "title", 160),
    summary: metin(govde, "summary", 400),
    content: icerigiHtmlYap(metin(govde, "content", 30_000)),
    categorySlug: metin(govde, "categorySlug", 80),
    sourceName: metin(govde, "sourceName", 120),
    sourceUrl,
    tags: etiketleriAyikla(govde.tags),
  };
}
