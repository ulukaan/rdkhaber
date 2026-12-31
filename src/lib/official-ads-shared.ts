/** ilan.gov.tr şehir kodu — Düzce */
export const DUZCE_CITY_ID = 36;

export const OFFICIAL_AD_TYPES = [
  { key: "icra", label: "İCRA", ats: 2, color: "#5BA3D9" },
  { key: "ihale", label: "İHALE", ats: 3, color: "#7A9A9C" },
  { key: "tebligat", label: "TEBLİGAT", ats: 4, color: "#E07A6A" },
  { key: "personel", label: "PERSONEL ALIMI", ats: 5, color: "#E8B04A" },
] as const;

export type OfficialAdType = (typeof OFFICIAL_AD_TYPES)[number]["key"];

const SITE_ORIGIN = "https://www.ilan.gov.tr";
const LIST_URL = `${SITE_ORIGIN}/ilan/tum-ilanlar?aci=${DUZCE_CITY_ID}&currentPage=1`;

export type OfficialAd = {
  id: string;
  adNo: string;
  title: string;
  advertiserName: string;
  city: string;
  county: string | null;
  adType: string | null;
  typeKey: OfficialAdType | null;
  publishedAt: string | null;
  href: string;
};

export type OfficialAdsBundle = {
  byType: Record<OfficialAdType, OfficialAd[]>;
  totals: Record<OfficialAdType, number>;
};

export function normalizeOfficialAdType(raw: string | null | undefined): OfficialAdType | null {
  const v = (raw ?? "").toLocaleUpperCase("tr-TR");
  if (v.includes("İCRA") || v.includes("ICRA")) return "icra";
  if (v.includes("İHALE") || v.includes("IHALE")) return "ihale";
  if (v.includes("TEBLİGAT") || v.includes("TEBLIGAT")) return "tebligat";
  if (v.includes("PERSONEL")) return "personel";
  return null;
}

export function getOfficialAdsListUrl(type?: OfficialAdType) {
  if (!type) return LIST_URL;
  const ats = OFFICIAL_AD_TYPES.find((t) => t.key === type)?.ats;
  if (!ats) return LIST_URL;
  return `${SITE_ORIGIN}/ilan/tum-ilanlar?aci=${DUZCE_CITY_ID}&ats=${ats}&currentPage=1`;
}

export { SITE_ORIGIN };
