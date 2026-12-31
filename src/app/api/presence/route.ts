import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { rateLimit } from "@/lib/rate-limit";
import { touchUserPresence } from "@/lib/presence";

export const dynamic = "force-dynamic";

/** POST /api/presence — oturumu açık üyenin çevrimiçi nabzı. */
export async function POST() {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    return new NextResponse(null, { status: 204 });
  }

  const limited = await rateLimit(`presence:${userId}`, { limit: 12, windowMs: 60_000 });
  if (!limited.ok) {
    return NextResponse.json({ ok: false, error: "rate_limit" }, { status: 429 });
  }

  try {
    await touchUserPresence(userId);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false, error: "presence" }, { status: 500 });
  }
}
