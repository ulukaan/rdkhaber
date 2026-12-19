import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/prisma";
import { CACHE_TAGS } from "@/lib/cache-tags";

/**
 * Kategoriler site iskeletinin parçası (Header, Footer, mega menü) ve her
 * sayfada render ediliyor. Veritabanı geçici olarak erişilemezse tüm sayfayı
 * düşürmek yerine boş menü dönüyoruz — getNavItems ve getSettings ile aynı
 * davranış.
 *
 * Bu önbelleksiz sürüm, zaten bir cache kapsamı içinden çağrılanlar içindir
 * (ör. nav-menu'nün varsayılan menüsü); iç içe unstable_cache kurmamak için
 * ayrı tutuluyor. Önbellekli sürüm için getCategoriesForNav kullanın.
 */
export async function fetchCategoriesForNav() {
  try {
    return await prisma.category.findMany({
      orderBy: { order: "asc" },
      select: { name: true, slug: true },
    });
  } catch (error) {
    console.error("[fetchCategoriesForNav]", error);
    return [];
  }
}

export const getCategoriesForNav = unstable_cache(fetchCategoriesForNav, ["categories-nav"], {
  revalidate: 300,
  tags: [CACHE_TAGS.categories],
});

export const getCategoriesWithChildren = unstable_cache(
  async () => {
    try {
      return await prisma.category.findMany({
        orderBy: { order: "asc" },
        include: { children: { select: { slug: true } } },
      });
    } catch (error) {
      console.error("[getCategoriesWithChildren]", error);
      return [];
    }
  },
  ["categories-tree"],
  { revalidate: 300, tags: [CACHE_TAGS.categories] },
);
