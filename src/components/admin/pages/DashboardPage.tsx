import Link from "next/link";
import type { ArticleStatus, Role } from "@prisma/client";
import { PanelCard } from "@/components/admin/PanelUI";
import { loadDashboardData, type PendingItem } from "@/lib/dashboard-data";
import {
  formatElapsed,
  formatPanelDateTime,
  formatPanelDay,
  publishingSummary,
  turkeyDaysBetween,
} from "@/lib/dashboard-summary";
import { cn } from "@/lib/utils";

const PENDING_META: Record<PendingItem["kind"], { label: string; action: string; path: string }> = {
  review: { label: "Onay bekleyen haber", action: "Oku ve onayla", path: "onay-kuyrugu" },
  comments: { label: "Okuyucu yorumu", action: "Yorumları aç", path: "yorumlar" },
  submissions: { label: "Okuyucu haberi", action: "Gönderileri aç", path: "haber-basvurulari" },
  tips: { label: "İhbar", action: "İhbarları aç", path: "ihbarlar" },
};

const STATUS_META: Record<ArticleStatus, { label: string; className: string }> = {
  PUBLISHED: { label: "Yayında", className: "text-emerald-800" },
  DRAFT: { label: "Taslak", className: "text-amber-800" },
  REVIEW: { label: "Onay bekliyor", className: "text-sky-800" },
  ARCHIVED: { label: "Arşiv", className: "text-ink-soft" },
};

const actionClass =
  "inline-flex min-h-11 shrink-0 items-center justify-center rounded-lg border border-border bg-white px-4 text-sm font-semibold text-ink transition-colors hover:border-brand hover:text-brand";

function CardHeader({ title, href, linkLabel }: { title: string; href?: string; linkLabel?: string }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3.5 sm:px-5">
      <h3 className="text-base font-bold text-ink">{title}</h3>
      {href ? (
        <Link href={href} className="text-sm font-semibold text-brand-dark underline-offset-4 hover:underline">
          {linkLabel}
        </Link>
      ) : null}
    </div>
  );
}

function Fact({ value, label }: { value: number; label: string }) {
  return (
    <div>
      <dd className="text-2xl font-bold tabular-nums text-ink">{value.toLocaleString("tr-TR")}</dd>
      <dt className="text-[13px] text-ink-soft">{label}</dt>
    </div>
  );
}

export async function DashboardPage({ role }: { role: Role }) {
  const basePath = role === "ADMIN" ? "/admin" : "/editor";
  const data = await loadDashboardData(role);
  const summary = publishingSummary(data, data.now);

  return (
    <div className="flex flex-col gap-5">
      <h2 className="text-2xl font-bold tracking-tight text-ink">
        {role === "ADMIN" ? "Genel Bakış" : "Editör Panosu"}
      </h2>

      <PanelCard className="flex flex-col gap-5 lg:flex-row lg:items-center lg:gap-8">
        <div className="min-w-0 lg:flex-[2]">
          <h3 className="text-xl font-bold text-ink">{summary.title}</h3>
          <p className="mt-1 text-sm text-ink-soft">{summary.detail}</p>
        </div>
        <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:flex-[3] [&>div]:flex [&>div]:flex-col">
          <Fact value={data.publishedToday} label="bugün" />
          <Fact value={data.published30d} label="son 30 gün" />
          <Fact value={data.published} label="yayında haber" />
          <Fact value={data.totalViews} label="toplam okunma" />
        </dl>
      </PanelCard>

      <div className="grid items-start gap-5 xl:grid-cols-[3fr_2fr]">
        <PanelCard padding={false}>
          <CardHeader title="Sizi bekleyenler" />
          {data.pending.length === 0 ? (
            <p className="px-4 py-8 text-sm text-ink-soft sm:px-5">
              Bekleyen iş yok. Yeni yorum, ihbar ve okuyucu haberi geldiğinde burada görünür.
            </p>
          ) : (
            <ul className="divide-y divide-border">
              {data.pending.map((item) => {
                const meta = PENDING_META[item.kind];
                return (
                  <li key={item.kind} className="flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3.5 sm:px-5">
                    <span className="min-w-7 text-[22px] font-bold tabular-nums text-ink">
                      {item.count.toLocaleString("tr-TR")}
                    </span>
                    <div className="min-w-0 flex-[1_1_220px]">
                      <p className="text-[15px] font-semibold text-ink">{meta.label}</p>
                      <p className="mt-0.5 break-words text-[13px] text-ink-soft">
                        {item.oldestText}
                        {item.oldestAt ? ` (${formatElapsed(item.oldestAt, data.now)})` : ""}
                      </p>
                    </div>
                    <Link href={`${basePath}/${meta.path}`} className={actionClass}>
                      {meta.action}
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </PanelCard>

        <PanelCard padding={false}>
          <CardHeader title="Ana manşet" href={`${basePath}/manset`} linkLabel="Manşetleri düzenle" />
          {data.headlines.length === 0 ? (
            <p className="px-4 py-8 text-sm text-ink-soft sm:px-5">Ana manşette haber yok.</p>
          ) : (
            <ol className="divide-y divide-border">
              {data.headlines.map((article, index) => (
                <li key={article.id}>
                  <Link
                    href={`${basePath}/makaleler/${article.id}`}
                    className="flex min-h-14 items-center gap-3 px-4 py-2 transition-colors hover:bg-surface/60 sm:px-5"
                  >
                    <span className="w-4 shrink-0 text-sm font-bold text-ink-soft">{index + 1}</span>
                    <span className="line-clamp-2 min-w-0 flex-1 text-sm font-semibold text-ink">
                      {article.title}
                    </span>
                    {article.publishedAt ? (
                      <span className="shrink-0 text-[13px] text-ink-soft">
                        {formatElapsed(article.publishedAt, data.now)}
                      </span>
                    ) : null}
                  </Link>
                </li>
              ))}
            </ol>
          )}
        </PanelCard>
      </div>

      <PanelCard padding={false}>
        <CardHeader title="Son eklenen haberler" href={`${basePath}/makaleler`} linkLabel="Tüm haberler" />
        {data.recent.length === 0 ? (
          <p className="px-4 py-8 text-sm text-ink-soft sm:px-5">Henüz haber yok.</p>
        ) : (
          <ul className="divide-y divide-border">
            {data.recent.map((article) => {
              const planned =
                article.status === "DRAFT" && article.scheduledAt && article.scheduledAt > data.now
                  ? article.scheduledAt
                  : null;
              const status = STATUS_META[article.status];
              const when = article.publishedAt ?? article.createdAt;
              return (
                <li
                  key={article.id}
                  className="flex flex-wrap items-center gap-x-5 gap-y-1 px-4 py-2 sm:px-5 md:flex-nowrap"
                >
                  <Link
                    href={`${basePath}/makaleler/${article.id}`}
                    className="line-clamp-2 min-w-0 basis-full py-1 text-[15px] font-semibold text-ink hover:text-brand-dark md:flex-1 md:basis-0"
                  >
                    {article.title}
                  </Link>
                  <span
                    className={cn(
                      "text-[13px] font-semibold md:w-24",
                      planned ? "text-sky-800" : status.className,
                    )}
                  >
                    {planned ? "Planlandı" : status.label}
                  </span>
                  <span className="text-[13px] text-ink-soft md:w-32">
                    {planned
                      ? formatPanelDateTime(planned)
                      : turkeyDaysBetween(when, data.now) > 30
                        ? formatPanelDay(when)
                        : formatElapsed(when, data.now)}
                  </span>
                  <span className="text-[13px] tabular-nums text-ink-soft md:w-24">
                    {article.status === "PUBLISHED"
                      ? `${article.viewCount.toLocaleString("tr-TR")} okunma`
                      : ""}
                  </span>
                  <Link
                    href={`${basePath}/makaleler/${article.id}`}
                    aria-label={`Düzenle: ${article.title}`}
                    className={cn(actionClass, "ml-auto")}
                  >
                    Düzenle
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </PanelCard>

      {data.site ? <SiteStatus site={data.site} /> : null}
    </div>
  );
}

function SiteStatus({
  site,
}: {
  site: NonNullable<Awaited<ReturnType<typeof loadDashboardData>>["site"]>;
}) {
  const items = [
    {
      label: "Google ölçümü",
      value: site.analyticsId
        ? "Analytics açık"
        : site.gtmId
          ? "Tag Manager açık"
          : "Kapalı, kimlik girilmemiş",
      href: "/admin/gorunum/google",
    },
    { label: "Haber botu", value: `${site.botSources} aktif kaynak`, href: "/admin/haber-botu" },
    { label: "Reklam", value: `${site.activeAds} aktif`, href: "/admin/reklamlar" },
    {
      label: "Medya",
      value: `${site.mediaCount.toLocaleString("tr-TR")} dosya, ${site.mediaSizeMb.toLocaleString("tr-TR", { maximumFractionDigits: 1 })} MB`,
      href: "/admin/medya",
    },
    {
      label: "Bülten",
      value: `${site.subscribers.toLocaleString("tr-TR")} abone`,
      href: "/admin/bulten",
    },
  ];

  return (
    <PanelCard padding={false}>
      <h3 className="sr-only">Site durumu</h3>
      <ul className="grid grid-cols-1 gap-1 p-2 min-[480px]:grid-cols-2 lg:grid-cols-5">
        {items.map((item) => (
          <li key={item.label}>
            <Link href={item.href} className="block rounded-lg px-3 py-2 transition-colors hover:bg-surface">
              <span className="block text-[13px] text-ink-soft">{item.label}</span>
              <span className="mt-0.5 block text-sm font-semibold text-ink">{item.value}</span>
            </Link>
          </li>
        ))}
      </ul>
    </PanelCard>
  );
}
