"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import type { Role } from "@prisma/client";
import { getPanelNav } from "@/lib/panel-nav";
import { panelPathForRole } from "@/lib/role";
import { foldTurkish } from "@/lib/turkish-fold";
import { cn } from "@/lib/utils";

const resultClass =
  "flex min-h-11 items-center gap-2.5 px-4 text-sm font-medium text-ink hover:bg-surface focus-visible:bg-surface focus-visible:outline-none";

/** Haberlerde arar; yazdıkça eşleşen panel sayfalarını da listeler. */
export function PanelSearch({ role, className }: { role: Role; className?: string }) {
  const router = useRouter();
  const rootRef = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);

  const term = query.trim();
  const folded = foldTurkish(term);
  const articleHref = `${panelPathForRole(role)}/makaleler?q=${encodeURIComponent(term)}`;
  const pages = term
    ? getPanelNav(role)
        .flatMap((group) => group.items)
        .filter((item) => foldTurkish(item.label).includes(folded))
        .slice(0, 6)
    : [];

  function close() {
    setOpen(false);
    setQuery("");
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  }

  return (
    <div
      ref={rootRef}
      className={cn("relative min-w-0", className)}
      onBlur={(event) => {
        if (!rootRef.current?.contains(event.relatedTarget as Node | null)) setOpen(false);
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") setOpen(false);
      }}
    >
      <form
        role="search"
        className="relative"
        onSubmit={(event) => {
          event.preventDefault();
          if (!term) return;
          router.push(articleHref);
          close();
        }}
      >
        <Search
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-soft"
          aria-hidden
        />
        <input
          type="search"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          aria-label="Panelde ara"
          placeholder={role === "ADMIN" ? "Haber, kişi veya ayar ara" : "Haber veya sayfa ara"}
          className="h-10 w-full rounded-lg border border-border bg-white pl-9 pr-3 text-sm text-ink placeholder:text-ink-soft focus:border-brand focus:outline-none"
        />
      </form>

      {open && term ? (
        // Tıklama odağı kaydırıp listeyi bağlantı çalışmadan kapatmasın.
        <div
          onMouseDown={(event) => event.preventDefault()}
          className="absolute inset-x-0 top-full z-50 mt-1.5 overflow-hidden rounded-xl border border-border bg-white py-1 shadow-xl"
        >
          <Link href={articleHref} onClick={close} className={resultClass}>
            <Search className="h-4 w-4 shrink-0 text-ink-soft" aria-hidden />
            <span className="truncate">Haberlerde ara: {term}</span>
          </Link>
          {role === "ADMIN" ? (
            <Link
              href={`/admin/kullanicilar?q=${encodeURIComponent(term)}`}
              onClick={close}
              className={resultClass}
            >
              <Search className="h-4 w-4 shrink-0 text-ink-soft" aria-hidden />
              <span className="truncate">Kullanıcılarda ara: {term}</span>
            </Link>
          ) : null}
          {pages.map((item) => (
            <Link key={item.href} href={item.href} onClick={close} className={resultClass}>
              <item.Icon className="h-4 w-4 shrink-0 text-ink-soft" aria-hidden />
              <span className="truncate">{item.label}</span>
            </Link>
          ))}
        </div>
      ) : null}
    </div>
  );
}
