"use client";

import Link from "next/link";
import { useState } from "react";
import type { HoroscopeItem } from "@/lib/horoscope";
import { shortenHoroscope } from "@/lib/horoscope";
import { cn } from "@/lib/utils";

function formatDateTr(iso: string) {
  const d = new Date(`${iso}T12:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("tr-TR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export function HoroscopeStrip({ items }: { items: HoroscopeItem[] }) {
  const [active, setActive] = useState(items[0]?.slug ?? "");
  const current = items.find((i) => i.slug === active) ?? items[0];
  if (!current) return null;

  return (
    <section className="mt-4 overflow-hidden border border-border bg-white" aria-label="Günlük burç yorumları">
      <div className="flex items-end justify-between gap-3 border-b border-border px-4 py-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-brand">Astroloji</p>
          <h2 className="text-lg font-extrabold tracking-tight text-ink">Günlük Burç</h2>
        </div>
        <p className="text-xs font-medium text-ink-soft">{formatDateTr(current.tarih)}</p>
      </div>

      <div
        className="grid grid-cols-3 gap-2 px-4 py-3 sm:grid-cols-4 lg:grid-cols-6"
        role="tablist"
        aria-label="Burç seçin"
      >
        {items.map((item) => {
          const on = item.slug === current.slug;
          return (
            <button
              key={item.slug}
              type="button"
              role="tab"
              aria-selected={on}
              onClick={() => setActive(item.slug)}
              className={cn(
                "flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border px-2 py-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
                on
                  ? "border-brand bg-brand text-white"
                  : "border-border bg-white text-ink hover:border-brand/40",
              )}
            >
              <span className="text-base leading-none" aria-hidden>
                {item.symbol}
              </span>
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </div>

      <div className="border-t border-border bg-surface px-4 py-4">
        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
          <p className="text-base font-extrabold text-ink">{current.label}</p>
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-brand">
            {current.dates}
          </p>
        </div>
        <p className="mt-2 text-sm leading-relaxed text-ink-soft">{shortenHoroscope(current.yorum)}</p>
        <Link
          href="/burclar"
          className="mt-3 inline-flex min-h-[44px] items-center text-sm font-semibold text-brand hover:underline"
        >
          Tüm burçlar →
        </Link>
      </div>
    </section>
  );
}
