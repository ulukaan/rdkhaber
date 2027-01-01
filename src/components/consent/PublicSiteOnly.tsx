"use client";

import { usePathname } from "next/navigation";

/** Reklam ve ölçüm etiketlerini yönetim ve editör panelinde yüklemez. */
export function PublicSiteOnly({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  if (/^\/(admin|editor)(\/|$)/.test(pathname)) return null;
  return children;
}
