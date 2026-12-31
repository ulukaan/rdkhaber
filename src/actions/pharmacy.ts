"use server";

import { DUZCE_DISTRICTS, getDutyPharmacyResult } from "@/lib/pharmacy";

export async function loadDutyPharmaciesAction(districtSlug: string) {
  const district = DUZCE_DISTRICTS.find((d) => d.slug === districtSlug);
  if (!district) return { error: "Geçersiz ilçe.", items: [], unavailable: true as const };

  const result = await getDutyPharmacyResult(
    "Düzce",
    district.slug === "merkez" ? undefined : district.name,
  );

  if (!result.ok) {
    return {
      error: `${district.name} için nöbetçi eczane listesi alınamadı.`,
      items: result.items,
      unavailable: true as const,
    };
  }

  return { items: result.items, unavailable: false as const };
}
