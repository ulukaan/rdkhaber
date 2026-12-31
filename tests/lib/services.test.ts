const FIXTURE = `<div class="vefat-grid"><div class="vefat-card"><div class="card-header"><h3 class="card-title">LEYLA SEZER</h3></div>
                    <div class="card-body"><div class="card-info-row"><span class="info-label">Baba Adı:</span>
                                <span class="info-value">YUSUF</span></div>
                            <div class="card-info-row"><span class="info-label">Anne Adı:</span>
                                <span class="info-value">HAT&#x130;CE</span></div><div class="card-info-row"><span class="info-label">Defin Tarihi:</span>
                                <span class="info-value">02.09.2026</span></div><div class="card-info-row"><span class="info-label">Ölüm Tarihi:</span>
                                <span class="info-value">01.09.2026</span></div><div class="card-info-row full-width"><span class="info-label">Cenaze Duyurusu:</span>
                                <span class="info-value">&#xD6;&#x11F;len Namaz&#x131;n&#x131; M&#xFC;teakip, &#x15E;ehitlik Camii'nde k&#x131;l&#x131;nacak cenaze namaz&#x131;n&#x131;n ard&#x131;ndan &#x15E;EH&#x130;R MEZARLI&#x11E;I'na defnedilecektir.</span></div><div class="card-info-row full-width"><span class="info-label">Cenaze Adresi:</span>
                                <span class="info-value">&#xC7;AY MAH. 541. SK. NO.:8 D&#xDC;ZCE</span></div></div><div class="mezarlik-banner"><span>&#x15E;EH&#x130;R MEZARLI&#x11E;I</span></div></div><div class="vefat-card"><div class="card-header"><h3 class="card-title">KEZBAN KARSON</h3></div>
                    <div class="card-body"><div class="card-info-row"><span class="info-label">Baba Adı:</span>
                                <span class="info-value">F&#x130;KR&#x130;</span></div></div></div></div>`;

import { describe, expect, it, vi } from "vitest";
import {
  buildPharmacyWidgetUrl,
  getDutyPharmacyResult,
  DEFAULT_EZCANE_WIDGET_KEY,
  filterDutyPharmaciesByDistrict,
  parseChamberPharmacyHtml,
  parsePharmacyWidgetHtml,
} from "@/lib/pharmacy";
import {
  filterObituariesByBurialDate,
  parseObituariesFromHtml,
  parseTrDate,
} from "@/lib/obituaries";
import { buildYandexTrafficWidgetUrl } from "@/lib/traffic";
import {
  filterAnnouncements,
  isUtilityOutageAnnouncement,
  parseAnnouncementDetailFromHtml,
  parseAnnouncementsListFromHtml,
} from "@/lib/municipality-announcements";
import { currentMonthYearInIstanbul } from "@/lib/prayer-times";

const ANNOUNCEMENT_LIST_FIXTURE = `<a href="/duyurular/su-kesintisi-duyurusu" class="ilanlar-list-item">
<div class="ilanlar-list-item-title">MERKEZ MAHALLESİ SU KESİNTİSİ</div></a>
<a href="/duyurular/2026-gelir-tarifesi" class="ilanlar-list-item">
<div class="ilanlar-list-item-title">2026 GELİR TARİFESİ</div></a>`;

const ANNOUNCEMENT_DETAIL_FIXTURE = `<h1 class="article-title">2026 GELİR TARİFESİ</h1>
<div class="article-meta"><span><i class="icon icon-calendar"></i> 13 Ağustos 2026, Perşembe</span></div>
<div class="article-body"><p>Test duyuru metni.</p></div>
<div class="article-attachments"><a href="/uploads/ekler/test.pdf" class="article-attachment-item">
<span class="article-attachment-ext">PDF</span><span class="article-attachment-name">test.pdf</span>
<span class="article-attachment-size">12 KB</span></a></div>`;

describe("service urls", () => {
  it("parses eczaneleri.org widget cards", () => {
    const html =
      '<div class="eczane"><p><a href="https://maps.example">Bahçelievler Eczanesi <i class="_m"></i></a><br/><i class="_p"></i> : 03804116348<br/><i class="_a"></i> : <b>Merkez </b> Nalbantoglu Mah. 2. Düzce Bulvarı 17/5b</p></div>';
    const rows = parsePharmacyWidgetHtml(html);
    expect(rows).toHaveLength(1);
    expect(rows[0]?.name).toBe("Bahçelievler Eczanesi");
    expect(rows[0]?.phone).toBe("03804116348");
    expect(rows[0]?.district).toBe("Merkez");
    expect(rows[0]?.address).toContain("Nalbantoglu");
  });

  it("keeps Konuralp and Kalıcı Konutlar in the Merkez list", () => {
    const rows = filterDutyPharmaciesByDistrict(
      [
        { name: "Park", address: "Konuralp", phone: "1", district: "Konuralp" },
        { name: "Bahçe", address: "Kalıcı", phone: "2", district: "Kalıcı Konutlar" },
        { name: "Kent", address: "Merkez", phone: "3", district: "Merkez" },
        { name: "Akçakoca Ecz", address: "Akçakoca", phone: "4", district: "Akçakoca" },
      ],
      "Merkez",
    );
    expect(rows.map((row) => row.name)).toEqual(["Park", "Bahçe", "Kent"]);
  });

  it("parses Duzce pharmacist chamber duty cards", () => {
    const html = `
      <h4 class="red border"><strong>ÜLKER ECZANESİ</strong></h4>
      <p> <i class='fa fa-arrow-right main-color'></i>
          GÖLYAKA          <br>
          <i class='fa fa-home main-color'></i>
          İMAMLAR MAH. CUMHURİYET CAD. NO:24/A          <br>
          <i class='fa fa-phone main-color'></i> <a class="gri" href="tel:03807114526">03807114526</a>
      </p>
      <h4 class="red border"><strong>PARK ECZANESİ</strong></h4>
      <p> <i class='fa fa-arrow-right main-color'></i>
          MERKEZ - KONURALP          <br>
          <i class='fa fa-home main-color'></i>
          ORHAN GAZİ MAH. KONURALP 431 SOKAK 93 F          <br>
          <i class='fa fa-phone main-color'></i> <a class="gri" href="tel:03805248313">03805248313</a>
      </p>`;
    const rows = parseChamberPharmacyHtml(html);
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({
      name: "ÜLKER ECZANESİ",
      district: "GÖLYAKA",
      phone: "03807114526",
    });
    expect(rows[1]?.district).toBe("KONURALP");
    expect(filterDutyPharmaciesByDistrict(rows, "Gölyaka").map((row) => row.name)).toEqual([
      "ÜLKER ECZANESİ",
    ]);
    expect(filterDutyPharmaciesByDistrict(rows, "Merkez").map((row) => row.name)).toEqual([
      "PARK ECZANESİ",
    ]);
  });

  it("does not present another district's list when the source ignores the district", async () => {
    const card =
      '<div class="eczane"><p><a href="#">Kent Eczanesi</a><br/><i class="_p"></i> : 0380<br/><i class="_a"></i> : <b>Merkez </b> Aziziye Mah.</p></div>';
    vi.stubGlobal("fetch", async () => new Response(`var eorg_html = "${card.replace(/"/g, '\\"')}";`));
    try {
      expect((await getDutyPharmacyResult("Düzce")).items).toHaveLength(1);
      expect(await getDutyPharmacyResult("Düzce", "Akçakoca")).toEqual({ ok: false, items: [] });
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("uses the chamber list for district pharmacies", async () => {
    const chamberHtml = `
      <h4 class="red border"><strong>ÜLKER ECZANESİ</strong></h4>
      <p> <i class='fa fa-arrow-right main-color'></i> GÖLYAKA <br>
          <i class='fa fa-home main-color'></i> İMAMLAR MAH. CUMHURİYET CAD. NO:24/A <br>
          <a href="tel:03807114526">03807114526</a></p>`;
    vi.stubGlobal("fetch", async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("duzceeo.org")) return new Response(chamberHtml);
      return new Response("var eorg_html = \"\";");
    });
    try {
      expect(await getDutyPharmacyResult("Düzce", "Gölyaka")).toEqual({
        ok: true,
        items: [
          {
            name: "ÜLKER ECZANESİ",
            address: "İMAMLAR MAH. CUMHURİYET CAD. NO:24/A",
            phone: "03807114526",
            district: "GÖLYAKA",
          },
        ],
      });
      expect(await getDutyPharmacyResult("Düzce", "Akçakoca")).toEqual({ ok: true, items: [] });
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("builds pharmacy widget url with district", () => {
    const url = buildPharmacyWidgetUrl("akcakoca");
    expect(url).toContain(DEFAULT_EZCANE_WIDGET_KEY);
    expect(url).toContain("ilce=Ak%C3%A7akoca");
  });

  it("builds yandex traffic widget for Düzce", () => {
    const url = buildYandexTrafficWidgetUrl("duzce");
    expect(url).toContain("yandex.com.tr/map-widget");
    expect(url).toContain("trf");
  });
});

describe("obituaries", () => {
  it("parses MEBIS vefat cards", () => {
    const entries = parseObituariesFromHtml(FIXTURE);
    expect(entries).toHaveLength(2);
    expect(entries[0]?.fullName).toBe("LEYLA SEZER");
    expect(entries[0]?.motherName).toBe("HATİCE");
    expect(entries[0]?.burialDate).toBe("02.09.2026");
    expect(entries[0]?.cemetery).toBe("ŞEHİR MEZARLIĞI");
    expect(entries[0]?.announcement).toContain("Şehitlik Camii");
  });

  it("parses tr date and filters by burial date", () => {
    expect(parseTrDate("02.09.2026")).toBe("2026-09-02");
    const entries = parseObituariesFromHtml(FIXTURE);
    expect(filterObituariesByBurialDate(entries, "2026-09-02")).toHaveLength(1);
  });
});

describe("municipality announcements", () => {
  it("parses announcement list", () => {
    const items = parseAnnouncementsListFromHtml(ANNOUNCEMENT_LIST_FIXTURE);
    expect(items).toHaveLength(2);
    expect(items[0]?.slug).toBe("su-kesintisi-duyurusu");
    expect(isUtilityOutageAnnouncement(items[0]!.title)).toBe(true);
  });

  it("filters utility announcements", () => {
    const items = parseAnnouncementsListFromHtml(ANNOUNCEMENT_LIST_FIXTURE);
    expect(filterAnnouncements(items, null, true)).toHaveLength(1);
  });

  it("parses announcement detail", () => {
    const detail = parseAnnouncementDetailFromHtml(ANNOUNCEMENT_DETAIL_FIXTURE, "2026-gelir-tarifesi");
    expect(detail?.title).toBe("2026 GELİR TARİFESİ");
    expect(detail?.publishedLabel).toContain("13 Ağustos 2026");
    expect(detail?.html).toContain("Test duyuru metni");
    expect(detail?.attachments[0]?.href).toContain("test.pdf");
  });
});

describe("prayer calendar helpers", () => {
  it("returns istanbul month/year", () => {
    const value = currentMonthYearInIstanbul(new Date("2026-09-02T10:00:00+03:00"));
    expect(value.month).toBe(9);
    expect(value.year).toBe(2026);
  });
});
