import { prisma } from "@/lib/prisma";
import { activeBreakingWhere } from "@/lib/breaking-news";

export type BreakingTickerItem = {
  title: string;
  slug: string;
};

/**
 * Önbelleksiz son dakika bandı verisi — API ve canlı yenileme için.
 * Band her sayfanın başlığında render edildiği için veritabanı hatasında
 * sayfayı düşürmek yerine boş liste döndürüyoruz.
 */
export async function fetchBreakingTickerItems(): Promise<BreakingTickerItem[]> {
  try {
    return await prisma.article.findMany({
      where: { status: "PUBLISHED", ...activeBreakingWhere() },
      orderBy: { publishedAt: "desc" },
      take: 10,
      select: { title: true, slug: true },
    });
  } catch (error) {
    console.error("[fetchBreakingTickerItems]", error);
    return [];
  }
}
