import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const { prisma, olustur } = vi.hoisted(() => ({
  prisma: {
    category: { findUnique: vi.fn(), findMany: vi.fn() },
    article: { findFirst: vi.fn(), findMany: vi.fn(), count: vi.fn() },
  },
  olustur: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({ prisma }));
vi.mock("@/lib/automation-api", () => ({
  createAutomationArticle: olustur,
  jsonOk: (data: object, status = 200) => Response.json({ ok: true, ...data }, { status }),
  jsonError: (error: string, status = 400) => Response.json({ ok: false, error }, { status }),
}));

import { GET, POST } from "@/app/api/ajan/haberler/route";

const anahtar = "a".repeat(32);
const cron = "c".repeat(32);
const gecerli = {
  title: "Başlık",
  summary: "Özet",
  content: "Bir\n\nİki",
  categorySlug: "gundem",
  sourceName: "Kurum",
  sourceUrl: "https://ornek.org/duyuru",
};

function istek(govde?: unknown, headers: Record<string, string> = { authorization: `Bearer ${anahtar}` }) {
  return new NextRequest("http://localhost/api/ajan/haberler", {
    method: govde === undefined ? "GET" : "POST",
    headers,
    body: govde === undefined ? undefined : JSON.stringify(govde),
  });
}

beforeEach(() => {
  vi.stubEnv("AJAN_API_KEY", anahtar);
  vi.stubEnv("N8N_API_KEY", "n".repeat(32));
  vi.stubEnv("CRON_SECRET", cron);
  prisma.category.findUnique.mockResolvedValue({ id: "k1" });
  prisma.category.findMany.mockResolvedValue([]);
  prisma.article.findFirst.mockResolvedValue(null);
  prisma.article.findMany.mockResolvedValue([]);
  prisma.article.count.mockResolvedValue(0);
  olustur.mockImplementation(async (g) => ({ id: "h1", title: g.title, status: g.status }));
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});

describe("/api/ajan/haberler", () => {
  it("anahtarsız isteği ve CRON_SECRET'ı reddeder", async () => {
    expect((await GET(istek(undefined, {}))).status).toBe(401);
    expect((await POST(istek(gecerli, { authorization: `Bearer ${cron}` }))).status).toBe(401);
    expect(olustur).not.toHaveBeenCalled();
  });

  it("ajan anahtarı CRON_SECRET ile aynıysa kapalı kalır", async () => {
    vi.stubEnv("CRON_SECRET", anahtar);
    expect((await POST(istek(gecerli))).status).toBe(401);
  });

  it("x-api-key başlığını kabul eder", async () => {
    expect((await GET(istek(undefined, { "x-api-key": anahtar }))).status).toBe(200);
  });

  it("yayın istense bile onay bekleyen haber oluşturur", async () => {
    const yanit = await POST(istek({ ...gecerli, status: "PUBLISHED", isBreaking: true }));
    expect(yanit.status).toBe(201);
    expect(await yanit.json()).toEqual({
      ok: true,
      id: "h1",
      title: "Başlık",
      status: "REVIEW",
      adminUrl: "/admin/makaleler/h1",
    });
    const kayit = olustur.mock.calls[0][0];
    expect(kayit).toMatchObject({ status: "REVIEW", categoryId: "k1", content: "<p>Bir</p><p>İki</p>" });
    expect(kayit).not.toHaveProperty("isBreaking");
  });

  it("temizlik sonrası boş kalan içeriği reddeder", async () => {
    const yanit = await POST(istek({ ...gecerli, content: "<script>alert(1)</script>" }));
    expect(yanit.status).toBe(400);
    expect(olustur).not.toHaveBeenCalled();
  });

  it("bilinmeyen kategori, mükerrer kaynak ve günlük sınırı bildirir", async () => {
    prisma.category.findUnique.mockResolvedValueOnce(null);
    expect((await POST(istek(gecerli))).status).toBe(400);
    prisma.article.findFirst.mockResolvedValueOnce({ id: "eski" });
    expect((await POST(istek(gecerli))).status).toBe(409);
    prisma.article.count.mockResolvedValueOnce(30);
    expect((await POST(istek(gecerli))).status).toBe(429);
    expect(olustur).not.toHaveBeenCalled();
  });
});
