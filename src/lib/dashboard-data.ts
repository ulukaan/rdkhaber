import { cache } from "react";
import { unstable_cache } from "next/cache";
import type { Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getSettings } from "@/lib/settings";
import { CACHE_TAGS } from "@/lib/cache-tags";
import { startOfTurkeyDay } from "@/lib/dashboard-summary";

export type PanelPendingCounts = {
  review: number;
  comments: number;
  submissions: number;
  tips: number;
};

/** Menü rozetleri ve ana ekran aynı istekte bu sayıları paylaşır; sorgular bir kez çalışır. */
export const getPanelPendingCounts = cache(async (): Promise<PanelPendingCounts> => {
  const [review, comments, submissions, tips] = await Promise.all([
    prisma.article.count({ where: { status: "REVIEW" } }),
    prisma.comment.count({ where: { approved: false } }),
    prisma.newsSubmission.count({ where: { status: "PENDING" } }),
    prisma.tip.count({ where: { status: "PENDING" } }),
  ]);
  return { review, comments, submissions, tips };
});

/** Seyrek değişen sayılar: her açılışta sorulmaz, en fazla 5 dakika eski olabilir. */
const getSiteCounts = unstable_cache(
  async () => {
    const [subscribers, media, activeAds, botSources] = await Promise.all([
      prisma.newsletterSubscriber.count({ where: { status: "ACTIVE" } }),
      prisma.media.aggregate({ _count: true, _sum: { size: true } }),
      prisma.adSlot.count({ where: { active: true } }),
      prisma.haberBotSource.count({ where: { enabled: true } }),
    ]);
    return {
      subscribers,
      mediaCount: media._count,
      mediaSizeMb: (media._sum.size ?? 0) / (1024 * 1024),
      activeAds,
      botSources,
    };
  },
  ["panel-site-counts"],
  { revalidate: 300, tags: [CACHE_TAGS.ads] },
);

export type PendingItem = {
  kind: keyof PanelPendingCounts;
  count: number;
  /** En uzun süredir bekleyen kaydın kısa metni ve tarihi. */
  oldestText: string;
  oldestAt: Date | null;
};

function shorten(text: string, max = 90) {
  const clean = text.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  return clean.length > max ? `${clean.slice(0, max - 1).trimEnd()}…` : clean;
}

/** Ayrıntı yalnızca bekleyen kayıt varsa sorgulanır. */
async function loadPendingItems(role: Role): Promise<PendingItem[]> {
  const counts = await getPanelPendingCounts();

  const [review, comment, submission, tip] = await Promise.all([
    // Onay yetkisi yalnızca yöneticide.
    role === "ADMIN" && counts.review > 0
      ? prisma.article.findFirst({
          where: { status: "REVIEW" },
          orderBy: { updatedAt: "asc" },
          select: { title: true, updatedAt: true },
        })
      : null,
    counts.comments > 0
      ? prisma.comment.findFirst({
          where: { approved: false },
          orderBy: { createdAt: "asc" },
          select: { content: true, createdAt: true },
        })
      : null,
    counts.submissions > 0
      ? prisma.newsSubmission.findFirst({
          where: { status: "PENDING" },
          orderBy: { createdAt: "asc" },
          select: { title: true, createdAt: true },
        })
      : null,
    counts.tips > 0
      ? prisma.tip.findFirst({
          where: { status: "PENDING" },
          orderBy: { createdAt: "asc" },
          select: { message: true, createdAt: true },
        })
      : null,
  ]);

  const items: PendingItem[] = [
    {
      kind: "review",
      count: role === "ADMIN" ? counts.review : 0,
      oldestText: shorten(review?.title ?? ""),
      oldestAt: review?.updatedAt ?? null,
    },
    {
      kind: "comments",
      count: counts.comments,
      oldestText: shorten(comment?.content ?? ""),
      oldestAt: comment?.createdAt ?? null,
    },
    {
      kind: "submissions",
      count: counts.submissions,
      oldestText: shorten(submission?.title ?? ""),
      oldestAt: submission?.createdAt ?? null,
    },
    {
      kind: "tips",
      count: counts.tips,
      oldestText: shorten(tip?.message ?? ""),
      oldestAt: tip?.createdAt ?? null,
    },
  ];
  return items.filter((item) => item.count > 0);
}

async function loadSiteStatus() {
  const [counts, settings] = await Promise.all([getSiteCounts(), getSettings()]);
  return {
    ...counts,
    analyticsId: settings.googleAnalyticsId.trim(),
    gtmId: settings.googleTagManagerId.trim(),
  };
}

export async function loadDashboardData(role: Role) {
  const now = new Date();

  const [pending, byStatus, publishedToday, published30d, latest, headlines, recent, site] =
    await Promise.all([
      loadPendingItems(role),
      prisma.article.groupBy({ by: ["status"], _count: true, _sum: { viewCount: true } }),
      prisma.article.count({
        where: { status: "PUBLISHED", publishedAt: { gte: startOfTurkeyDay(now) } },
      }),
      prisma.article.count({
        where: {
          status: "PUBLISHED",
          publishedAt: { gte: new Date(now.getTime() - 30 * 24 * 60 * 60_000) },
        },
      }),
      prisma.article.findFirst({
        where: { status: "PUBLISHED", publishedAt: { not: null } },
        orderBy: { publishedAt: "desc" },
        select: { publishedAt: true },
      }),
      // Ana sayfadaki sıra ile aynı: en yeni yayın önce.
      prisma.article.findMany({
        where: { status: "PUBLISHED", isFeatured: true },
        orderBy: { publishedAt: "desc" },
        take: 5,
        select: { id: true, title: true, publishedAt: true },
      }),
      prisma.article.findMany({
        orderBy: { createdAt: "desc" },
        take: 6,
        select: {
          id: true,
          title: true,
          status: true,
          viewCount: true,
          createdAt: true,
          publishedAt: true,
          scheduledAt: true,
        },
      }),
      role === "ADMIN" ? loadSiteStatus() : null,
    ]);

  return {
    now,
    pending,
    published: byStatus.find((row) => row.status === "PUBLISHED")?._count ?? 0,
    totalViews: byStatus.reduce((sum, row) => sum + (row._sum.viewCount ?? 0), 0),
    publishedToday,
    published30d,
    lastPublishedAt: latest?.publishedAt ?? null,
    headlines,
    recent,
    site,
  };
}
