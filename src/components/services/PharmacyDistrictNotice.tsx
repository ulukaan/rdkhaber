/** İlçe listesi alınamadığında yanlış (Merkez) liste yerine gösterilir. */
export function PharmacyDistrictNotice({ districtName }: { districtName: string }) {
  return (
    <p className="px-4 py-6 text-center text-sm text-ink-soft">
      {districtName} nöbetçi eczane listesine şu an ulaşılamıyor.
    </p>
  );
}
