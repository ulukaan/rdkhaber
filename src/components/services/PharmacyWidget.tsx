"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { MapPin, Phone } from "lucide-react";
import { buildPharmacyWidgetUrl, DUZCE_DISTRICTS, type DutyPharmacy } from "@/lib/pharmacy";
import { loadDutyPharmaciesAction } from "@/actions/pharmacy";
import { PharmacyDistrictNotice } from "@/components/services/PharmacyDistrictNotice";
import { cn } from "@/lib/utils";

export function PharmacyWidget({
  initialDistrict = "merkez",
  apiPharmacies = null,
  unavailable = false,
}: {
  initialDistrict?: string;
  apiPharmacies?: DutyPharmacy[] | null;
  unavailable?: boolean;
}) {
  const [district, setDistrict] = useState(initialDistrict);
  const [items, setItems] = useState(apiPharmacies ?? []);
  const [sourceDown, setSourceDown] = useState(unavailable);
  const [pending, start] = useTransition();
  const widgetUrl = useMemo(() => buildPharmacyWidgetUrl(district), [district]);
  const districtName = DUZCE_DISTRICTS.find((d) => d.slug === district)?.name ?? "Merkez";

  useEffect(() => {
    if ((apiPharmacies?.length ?? 0) > 0 || !unavailable) return;
    start(async () => {
      const result = await loadDutyPharmaciesAction(initialDistrict);
      setItems(result.items ?? []);
      setSourceDown(Boolean(result.unavailable));
    });
  }, [apiPharmacies, initialDistrict, unavailable]);

  function onDistrictChange(slug: string) {
    setDistrict(slug);
    start(async () => {
      const result = await loadDutyPharmaciesAction(slug);
      setItems(result.items ?? []);
      setSourceDown(Boolean(result.unavailable));
    });
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap gap-2" role="group" aria-label="İlçe seçimi">
        {DUZCE_DISTRICTS.map((item) => (
          <button
            key={item.slug}
            type="button"
            onClick={() => onDistrictChange(item.slug)}
            aria-pressed={district === item.slug}
            disabled={pending}
            className={cn(
              "min-h-[44px] rounded-xl border px-3 py-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:opacity-60",
              district === item.slug
                ? "border-brand bg-brand text-white"
                : "border-border bg-white text-ink hover:border-brand/40",
            )}
          >
            {item.name}
          </button>
        ))}
      </div>

      {pending ? (
        <div className="grid gap-3 sm:grid-cols-2" aria-busy="true" aria-live="polite">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="h-32 animate-pulse rounded-2xl border border-border bg-surface" />
          ))}
        </div>
      ) : items.length > 0 ? (
        <ul className="grid gap-3 sm:grid-cols-2">
          {items.map((item) => (
            <li
              key={`${item.name}-${item.phone}`}
              className="rounded-2xl border border-border bg-white p-4 shadow-sm"
            >
              <h2 className="font-bold text-ink">{item.name}</h2>
              {item.district ? (
                <p className="mt-1 text-xs font-semibold uppercase tracking-wide text-brand">
                  {item.district}
                </p>
              ) : null}
              <p className="mt-2 flex items-start gap-2 text-sm text-ink-soft">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                {item.address}
              </p>
              {item.phone ? (
                <a
                  href={`tel:${item.phone.replace(/\s/g, "")}`}
                  className="mt-3 inline-flex min-h-[44px] items-center gap-2 text-sm font-semibold text-brand hover:underline"
                >
                  <Phone className="h-4 w-4" aria-hidden />
                  {item.phone}
                </a>
              ) : null}
            </li>
          ))}
        </ul>
      ) : sourceDown && district !== "merkez" ? (
        <div className="rounded-2xl border border-dashed border-border bg-surface">
          <PharmacyDistrictNotice districtName={districtName} />
        </div>
      ) : sourceDown ? (
        <div className="overflow-hidden rounded-2xl border border-border bg-white shadow-sm">
          <p className="border-b border-border px-4 py-3 text-sm text-ink-soft">
            Liste şu an alınamadı. Nöbetçi eczaneler aşağıdaki pencerede gösteriliyor.
          </p>
          <iframe
            key={widgetUrl}
            src={widgetUrl}
            title="Nöbetçi eczaneler"
            className="min-h-[520px] w-full border-0 sm:min-h-[640px]"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        </div>
      ) : (
        <p className="rounded-2xl border border-dashed border-border bg-surface px-4 py-8 text-sm text-ink-soft">
          {districtName} için bugün nöbetçi eczane kaydı bulunamadı. Merkez listesini veya telefon teyidini
          kullanabilirsiniz.
        </p>
      )}

      <p className="text-xs leading-relaxed text-ink-soft">
        Eczaneler ertesi gün <strong>08:30</strong>&apos;a kadar nöbetçidir. Gitmeden önce telefonla
        teyit etmenizi öneririz.
      </p>
    </div>
  );
}
