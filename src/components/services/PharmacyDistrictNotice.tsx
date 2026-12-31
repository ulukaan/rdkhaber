import { EDEVLET_PHARMACY_URL } from "@/lib/pharmacy";

/** İlçe listesi alınamadığında yanlış (Merkez) liste yerine gösterilir. */
export function PharmacyDistrictNotice({ districtName }: { districtName: string }) {
  return (
    <div className="space-y-2 px-4 py-6 text-center text-sm">
      <p className="text-ink-soft">
        {districtName} nöbetçi eczane listesine şu an ulaşılamıyor.
      </p>
      <a
        href={EDEVLET_PHARMACY_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="font-semibold text-brand hover:underline"
      >
        e-Devlet&apos;ten sorgulayın →
      </a>
    </div>
  );
}
