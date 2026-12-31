import { describe, expect, it } from "vitest";
import { ajanHaberiAyikla, ajanYetkiliMi } from "@/lib/ajan-girdi";

const anahtar = "a".repeat(32);
const yonetici = "y".repeat(32);
const gecerli = {
  title: "Başlık",
  summary: "Özet",
  content: "<p>Metin</p>",
  categorySlug: "gundem",
  sourceName: "Kurum",
  sourceUrl: "https://ornek.org/duyuru",
};

describe("ajan anahtarı", () => {
  it("doğru anahtarı kabul eder", () => {
    expect(ajanYetkiliMi(`Bearer ${anahtar}`, anahtar, yonetici)).toBe(true);
  });

  it("yanlış, boş, kısa veya yönetici ile aynı anahtarı reddeder", () => {
    expect(ajanYetkiliMi("Bearer yanlis", anahtar, yonetici)).toBe(false);
    expect(ajanYetkiliMi(null, anahtar, yonetici)).toBe(false);
    expect(ajanYetkiliMi("Bearer kisa", "kisa", yonetici)).toBe(false);
    expect(ajanYetkiliMi(`Bearer ${anahtar}`, undefined, yonetici)).toBe(false);
    expect(ajanYetkiliMi(`Bearer ${yonetici}`, yonetici, yonetici)).toBe(false);
  });
});

describe("ajan haberi", () => {
  it("yayın ve manşet alanlarını atar", () => {
    const sonuc = ajanHaberiAyikla({
      ...gecerli,
      status: "PUBLISHED",
      isBreaking: true,
      publishedAt: "2026-01-01",
      authorId: "x",
    });
    expect(Object.keys(sonuc).sort()).toEqual([
      "categorySlug", "content", "sourceName", "sourceUrl", "summary", "tags", "title",
    ]);
  });

  it("kaynaksız veya zararlı adresli haberi reddeder", () => {
    expect(() => ajanHaberiAyikla({ ...gecerli, sourceUrl: "" })).toThrow();
    expect(() => ajanHaberiAyikla({ ...gecerli, sourceUrl: "javascript:alert(1)" })).toThrow();
    expect(() => ajanHaberiAyikla({ ...gecerli, title: "x".repeat(161) })).toThrow();
    expect(() => ajanHaberiAyikla(null)).toThrow();
  });
});
