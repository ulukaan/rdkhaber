import { ArticleListPage } from "@/components/admin/pages/ArticleListPage";

export const metadata = { title: "Haberler" };

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ q?: string | string[] }>;
}) {
  const { q } = await searchParams;
  const query = typeof q === "string" ? q.trim() : "";
  return <ArticleListPage basePath="/admin/makaleler" bulkEnabled canDelete query={query} />;
}
