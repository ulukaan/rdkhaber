"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { Users } from "lucide-react";
import { PRESENCE_POLL_MS, type ActiveUser } from "@/lib/presence-window";
import { roleLabel } from "@/lib/role";
import { cn, formatRelativeTime } from "@/lib/utils";

type PresencePayload = {
  ok?: boolean;
  count?: number;
  users?: ActiveUser[];
};

function initials(name: string) {
  const parts = name.trim().split(/\s+/).slice(0, 2);
  return parts.map((part) => part[0]).join("") || "?";
}

export function ActiveUsersMenu() {
  const menuId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const closeTimer = useRef<number | undefined>(undefined);
  const [open, setOpen] = useState(false);
  const [count, setCount] = useState<number | null>(null);
  const [users, setUsers] = useState<ActiveUser[]>([]);
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      // Arka plandaki sekme sunucuya istek atmasın.
      if (document.visibilityState === "hidden") return;
      try {
        const response = await fetch("/api/admin/presence", {
          credentials: "same-origin",
          cache: "no-store",
        });
        if (!response.ok) throw new Error("presence");
        const data = (await response.json()) as PresencePayload;
        if (cancelled) return;
        setUsers(data.users ?? []);
        setCount(data.count ?? data.users?.length ?? 0);
        setError(false);
      } catch {
        if (!cancelled) setError(true);
      }
    }

    void load();
    const timer = window.setInterval(() => {
      void load();
    }, PRESENCE_POLL_MS);
    const onVisible = () => void load();
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVisible);
      window.clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const onDoc = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function cancelClose() {
    if (closeTimer.current) window.clearTimeout(closeTimer.current);
  }

  function openMenu() {
    cancelClose();
    setOpen(true);
  }

  function scheduleClose() {
    cancelClose();
    closeTimer.current = window.setTimeout(() => setOpen(false), 160);
  }

  const label =
    count === null ? "Aktif kullanıcılar yükleniyor" : `${count} aktif kullanıcı`;

  return (
    <div
      ref={rootRef}
      className="relative"
      onMouseEnter={openMenu}
      onMouseLeave={scheduleClose}
    >
      <button
        type="button"
        aria-expanded={open}
        aria-controls={menuId}
        aria-haspopup="dialog"
        aria-label={label}
        title="Aktif kullanıcılar"
        onClick={() => setOpen((value) => !value)}
        onFocus={openMenu}
        className={cn(
          "inline-flex h-10 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition-colors",
          open
            ? "border-brand text-brand"
            : "border-border text-ink-soft hover:border-brand hover:text-brand",
        )}
      >
        <span className="relative flex h-2 w-2" aria-hidden>
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-online opacity-60" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-online" />
        </span>
        <Users className="h-3.5 w-3.5" aria-hidden />
        <span className="tabular-nums text-ink">{count === null ? "—" : count}</span>
        <span className="hidden sm:inline">aktif</span>
      </button>

      {open ? (
        <div
          id={menuId}
          role="dialog"
          aria-label="Aktif kullanıcılar"
          className="absolute right-0 z-50 mt-2 w-[min(100vw-1.5rem,20rem)] overflow-hidden rounded-xl border border-border bg-white shadow-xl"
        >
          <div className="border-b border-border px-4 py-3">
            <p className="text-sm font-bold text-ink">Şu an aktif</p>
            <p className="mt-0.5 text-xs text-ink-soft">Son 2 dakikada sitede olan üyeler</p>
          </div>

          {error ? (
            <p className="px-4 py-8 text-center text-sm text-ink-soft">Liste alınamadı.</p>
          ) : count === null ? (
            <div className="space-y-2 px-4 py-3" aria-hidden>
              <div className="h-10 animate-pulse rounded-lg bg-surface" />
              <div className="h-10 animate-pulse rounded-lg bg-surface" />
            </div>
          ) : users.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-ink-soft">Şu an aktif kullanıcı yok.</p>
          ) : (
            <ul className="max-h-80 overflow-y-auto py-1">
              {users.map((person) => (
                <li key={person.id}>
                  <Link
                    href={`/admin/kullanicilar/${person.id}`}
                    className="flex items-center gap-3 px-4 py-2.5 transition-colors hover:bg-surface"
                    onClick={() => setOpen(false)}
                  >
                    {person.avatarUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={person.avatarUrl}
                        alt=""
                        width={32}
                        height={32}
                        className="h-8 w-8 rounded-full object-cover ring-1 ring-border"
                      />
                    ) : (
                      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand text-[11px] font-bold uppercase text-white">
                        {initials(person.name)}
                      </span>
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-ink">{person.name}</span>
                      <span className="block text-xs text-ink-soft">
                        {roleLabel(person.role)} · {formatRelativeTime(person.lastSeenAt)}
                      </span>
                    </span>
                    <span className="h-2 w-2 shrink-0 rounded-full bg-online" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}
    </div>
  );
}
