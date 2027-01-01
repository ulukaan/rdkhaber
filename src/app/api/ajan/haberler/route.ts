import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { createAutomationArticle, jsonError, jsonOk } from "@/lib/automation-api";
import { htmlToSpeechText, sanitizeArticleHtml } from "@/lib/article-html";
import { AJAN_IMZA, ajanHaberiAyikla, ajanYetkiliMi } from "@/lib/ajan-girdi";

// Ajanların tek kapısı: okur ve yalnızca REVIEW (onay bekleyen) haber oluşturur.
// Güncelleme, silme ve yayınlama bilerek yoktur.

const GUNLUK_SINIR = 30;

function yetkili(request: NextRequest) {
  return ajanYetkiliMi(
    request.headers.get("authorization") || request.headers.get("x-api-key"),
    process.env.AJAN_API_KEY,
    process.env.N8N_API_KEY,
    process.env.CRON_SECRET,
    process.env.AUTH_SECRET,
  );
}

/** Kategoriler ve mükerrer kontrolü için son haberler. */
export async function GET(request: NextRequest) {
  if (!yetkili(request)) return jsonError("Yetkisiz.", 401);

  const [categories, articles] = await Promise.all([
    prisma.category.findMany({ orderBy: { order: "asc" }, select: { slug: true, name: true } }),
    prisma.article.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
      select: { title: true, status: true, sourceUrl: true, createdAt: true },
    }),
  ]);
  return jsonOk({ categories, articles });
}

export async function POST(request: NextRequest) {
  if (!yetkili(request)) return jsonError("Yetkisiz.", 401);

  let haber;
  try {
    haber = ajanHaberiAyikla(await request.json());
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : "Geçersiz istek.", 400);
  }

  if (!htmlToSpeechText(sanitizeArticleHtml(haber.content))) {
    return jsonError("'content' okunabilir metin içermiyor.", 400);
  }

  try {
    const [kategori, mukerrer, bugun] = await Promise.all([
      prisma.category.findUnique({ where: { slug: haber.categorySlug }, select: { id: true } }),
      prisma.article.findFirst({ where: { sourceUrl: haber.sourceUrl }, select: { id: true } }),
      prisma.article.count({
        where: { reporterName: AJAN_IMZA, createdAt: { gte: new Date(Date.now() - 86_400_000) } },
      }),
    ]);
    if (!kategori) return jsonError("Kategori bulunamadı.", 400);
    if (mukerrer) return jsonError("Bu kaynak adresinden haber zaten var.", 409);
    if (bugun >= GUNLUK_SINIR) return jsonError("Günlük taslak sınırı doldu.", 429);

    const article = await createAutomationArticle({
      ...haber,
      categoryId: kategori.id,
      status: "REVIEW",
      reporterName: AJAN_IMZA,
    });
    return jsonOk(
      {
        id: article.id,
        title: article.title,
        status: article.status,
        adminUrl: `/admin/makaleler/${article.id}`,
      },
      201,
    );
  } catch (error) {
    console.error("ajan/haberler", error);
    return jsonError("Haber kaydedilemedi.", 500);
  }
}
