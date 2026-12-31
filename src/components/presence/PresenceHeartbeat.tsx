"use client";

import { useEffect } from "react";
import { PRESENCE_HEARTBEAT_MS } from "@/lib/presence-window";

/**
 * Oturumu açık üyeyi çevrimiçi tutar.
 * Site HTML'ini dinamikleştirmemek için oturum istemcide okunur.
 */
export function PresenceHeartbeat() {
  useEffect(() => {
    let cancelled = false;
    let timer: number | undefined;
    let loggedIn = false;

    async function ping() {
      if (cancelled || !loggedIn) return;
      if (document.visibilityState === "hidden") return;
      try {
        await fetch("/api/presence", {
          method: "POST",
          credentials: "same-origin",
          cache: "no-store",
        });
      } catch {
        // ağ kopması bir sonraki nabızda toparlanır
      }
    }

    async function start() {
      try {
        const response = await fetch("/api/auth/session", {
          credentials: "same-origin",
          cache: "no-store",
        });
        const data = (await response.json()) as { user?: { id?: string } } | null;
        loggedIn = Boolean(data?.user?.id);
      } catch {
        loggedIn = false;
      }
      if (!loggedIn || cancelled) return;
      await ping();
      timer = window.setInterval(() => {
        void ping();
      }, PRESENCE_HEARTBEAT_MS);
    }

    const onVisible = () => {
      if (document.visibilityState === "visible") void ping();
    };

    void start();
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      cancelled = true;
      if (timer) window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  return null;
}
