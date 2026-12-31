import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { readBearerOrRaw, safeEqual } from "@/lib/timing-safe";

function authorized(req: Request) {
  const secret = process.env.HEALTH_CHECK_SECRET?.trim();
  if (!secret) return false;
  const token = readBearerOrRaw(req.headers.get("authorization"));
  if (!token) return false;
  return safeEqual(token, secret);
}

export async function GET(req: Request) {
  if (!authorized(req)) {
    return NextResponse.json({ ok: true });
  }

  const started = Date.now();
  try {
    await prisma.$queryRaw`SELECT 1`;
    const body: Record<string, unknown> = {
      ok: true,
      db: "up",
      latencyMs: Date.now() - started,
    };
    if (process.env.NODE_ENV !== "production") {
      body.env = process.env.NODE_ENV;
    }
    return NextResponse.json(body);
  } catch {
    return NextResponse.json({ ok: false, db: "down" }, { status: 503 });
  }
}
