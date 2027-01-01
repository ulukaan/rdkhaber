import type { Role } from "@prisma/client";
import type { Session } from "next-auth";
import { getPanelPendingCounts } from "@/lib/dashboard-data";
import { getSettings } from "@/lib/settings";
import { PanelChrome } from "@/components/admin/PanelChrome";

export async function PanelShell({
  role,
  user,
  children,
}: {
  role: Role;
  user: NonNullable<Session["user"]>;
  children: React.ReactNode;
}) {
  const [pending, settings] = await Promise.all([
    role === "USER" ? Promise.resolve(undefined) : getPanelPendingCounts(),
    getSettings(),
  ]);

  return (
    <PanelChrome
      role={role}
      user={user}
      siteName={settings.siteName}
      logoUrl={settings.logoUrl || undefined}
      pending={pending}
    >
      {children}
    </PanelChrome>
  );
}
