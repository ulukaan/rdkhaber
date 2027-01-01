/** Panel ana ekranının tarih ve özet metinleri. Takvim günü her zaman Türkiye saatine göredir. */
const TIME_ZONE = "Europe/Istanbul";
const DAY_MS = 24 * 60 * 60_000;
/** Türkiye 2016'dan beri kalıcı olarak UTC+3. */
const TURKEY_OFFSET_MS = 3 * 60 * 60_000;

function turkeyDayIndex(date: Date) {
  return Math.floor((date.getTime() + TURKEY_OFFSET_MS) / DAY_MS);
}

/** Türkiye saatiyle bugünün başlangıcı; sunucu UTC çalışsa da doğru günü verir. */
export function startOfTurkeyDay(now = new Date()) {
  return new Date(turkeyDayIndex(now) * DAY_MS - TURKEY_OFFSET_MS);
}

export function turkeyDaysBetween(from: Date, to: Date) {
  return turkeyDayIndex(to) - turkeyDayIndex(from);
}

export function formatPanelDay(date: Date) {
  return new Intl.DateTimeFormat("tr-TR", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: TIME_ZONE,
  }).format(date);
}

export function formatPanelDateTime(date: Date) {
  return new Intl.DateTimeFormat("tr-TR", {
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: TIME_ZONE,
  }).format(date);
}

/** "5 dakika önce", "3 saat önce", "dün", "105 gün önce" */
export function formatElapsed(date: Date, now = new Date()) {
  const minutes = Math.floor((now.getTime() - date.getTime()) / 60_000);
  if (minutes < 1) return "az önce";
  if (minutes < 60) return `${minutes} dakika önce`;
  if (minutes < 24 * 60) return `${Math.floor(minutes / 60)} saat önce`;
  const days = Math.max(1, turkeyDaysBetween(date, now));
  return days === 1 ? "dün" : `${days.toLocaleString("tr-TR")} gün önce`;
}

export function publishingSummary(
  input: { publishedToday: number; lastPublishedAt: Date | null },
  now = new Date(),
) {
  if (!input.lastPublishedAt) {
    return {
      title: "Henüz yayınlanmış haber yok",
      detail: "İlk haberi sağ üstteki Yeni haber düğmesiyle ekleyebilirsiniz.",
    };
  }

  const detail = `Son haber: ${formatPanelDateTime(input.lastPublishedAt)}`;
  if (input.publishedToday > 0) {
    return {
      title: `Bugün ${input.publishedToday.toLocaleString("tr-TR")} haber yayınlandı`,
      detail,
    };
  }

  const days = turkeyDaysBetween(input.lastPublishedAt, now);
  if (days <= 1) return { title: "Bugün henüz haber yayınlanmadı", detail };
  return {
    title: `Son haber ${days.toLocaleString("tr-TR")} gün önce yayınlandı`,
    detail: `${formatPanelDay(input.lastPublishedAt)} tarihinden beri yeni haber yok.`,
  };
}
