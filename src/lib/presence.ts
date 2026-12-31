import { prisma } from "@/lib/prisma";
import {
  PRESENCE_LIST_LIMIT,
  presenceCutoff,
  shouldTouchPresence,
  type ActiveUser,
} from "@/lib/presence-window";

export {
  PRESENCE_ACTIVE_MS,
  PRESENCE_HEARTBEAT_MS,
  PRESENCE_LIST_LIMIT,
  PRESENCE_POLL_MS,
  PRESENCE_TOUCH_THROTTLE_MS,
  isPresenceActive,
  presenceCutoff,
  shouldTouchPresence,
  type ActiveUser,
} from "@/lib/presence-window";

/** Oturumu açık kullanıcının son görülme zamanını günceller. */
export async function touchUserPresence(userId: string, now = new Date()) {
  const current = await prisma.user.findUnique({
    where: { id: userId },
    select: { lastSeenAt: true, active: true },
  });
  if (!current?.active) return false;
  if (!shouldTouchPresence(current.lastSeenAt, now)) return true;

  await prisma.user.update({
    where: { id: userId },
    data: { lastSeenAt: now },
  });
  return true;
}

/** Admin paneli: şu an aktif üyeler. */
export async function listActiveUsers(now = new Date()): Promise<ActiveUser[]> {
  const rows = await prisma.user.findMany({
    where: {
      active: true,
      lastSeenAt: { gte: presenceCutoff(now) },
    },
    orderBy: [{ lastSeenAt: "desc" }, { name: "asc" }],
    take: PRESENCE_LIST_LIMIT,
    select: {
      id: true,
      name: true,
      role: true,
      avatarUrl: true,
      lastSeenAt: true,
    },
  });

  return rows.flatMap((row) => {
    if (!row.lastSeenAt) return [];
    return [
      {
        id: row.id,
        name: row.name,
        role: row.role,
        avatarUrl: row.avatarUrl,
        lastSeenAt: row.lastSeenAt.toISOString(),
      },
    ];
  });
}
