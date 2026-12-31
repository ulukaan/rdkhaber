import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { listActiveUsers } from "@/lib/presence";

export const dynamic = "force-dynamic";

/** GET /api/admin/presence — yönetici için aktif üye listesi. */
export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ ok: false, error: "auth" }, { status: 401 });
  }
  if (session.user.role !== "ADMIN") {
    return NextResponse.json({ ok: false, error: "forbidden" }, { status: 403 });
  }

  try {
    const users = await listActiveUsers();
    return NextResponse.json(
      { ok: true, count: users.length, users },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return NextResponse.json({ ok: false, error: "presence" }, { status: 500 });
  }
}
