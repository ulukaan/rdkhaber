import { describe, expect, it } from "vitest";
import {
  formatElapsed,
  publishingSummary,
  startOfTurkeyDay,
  turkeyDaysBetween,
} from "@/lib/dashboard-summary";

const now = new Date("2027-01-01T06:52:00Z");

describe("dashboard-summary", () => {
  it("günü Türkiye saatiyle başlatır", () => {
    expect(startOfTurkeyDay(now).toISOString()).toBe("2026-12-31T21:00:00.000Z");
    expect(startOfTurkeyDay(new Date("2026-12-31T21:30:00Z")).toISOString()).toBe(
      "2026-12-31T21:00:00.000Z",
    );
    expect(startOfTurkeyDay(new Date("2026-12-31T20:59:00Z")).toISOString()).toBe(
      "2026-12-30T21:00:00.000Z",
    );
  });

  it("uzun süredir haber yoksa gün sayısını söyler", () => {
    const lastPublishedAt = new Date("2026-09-18T04:26:00Z");
    expect(turkeyDaysBetween(lastPublishedAt, now)).toBe(105);
    expect(publishingSummary({ publishedToday: 0, lastPublishedAt }, now)).toEqual({
      title: "Son haber 105 gün önce yayınlandı",
      detail: "18 Eylül 2026 tarihinden beri yeni haber yok.",
    });
  });

  it("bugün, dün ve hiç haber yok durumlarını ayırır", () => {
    expect(publishingSummary({ publishedToday: 3, lastPublishedAt: now }, now).title).toBe(
      "Bugün 3 haber yayınlandı",
    );
    expect(
      publishingSummary({ publishedToday: 0, lastPublishedAt: new Date("2026-12-31T15:00:00Z") }, now)
        .title,
    ).toBe("Bugün henüz haber yayınlanmadı");
    expect(publishingSummary({ publishedToday: 0, lastPublishedAt: null }, now).title).toBe(
      "Henüz yayınlanmış haber yok",
    );
  });

  it("geçen süreyi yazar", () => {
    expect(formatElapsed(new Date("2027-01-01T06:51:40Z"), now)).toBe("az önce");
    expect(formatElapsed(new Date("2027-01-01T04:00:00Z"), now)).toBe("2 saat önce");
    expect(formatElapsed(new Date("2026-12-31T05:00:00Z"), now)).toBe("dün");
    expect(formatElapsed(new Date("2026-12-27T05:00:00Z"), now)).toBe("5 gün önce");
  });
});
