/** Son görülme bu penceredeyse kullanıcı çevrimiçi sayılır. */
export const PRESENCE_ACTIVE_MS = 2 * 60_000;
/** İstemci nabız aralığı. */
export const PRESENCE_HEARTBEAT_MS = 30_000;
/** Aynı kullanıcı için DB yazısını seyrelt. */
export const PRESENCE_TOUCH_THROTTLE_MS = 20_000;
export const PRESENCE_LIST_LIMIT = 50;
export const PRESENCE_POLL_MS = 15_000;

export type ActiveUser = {
  id: string;
  name: string;
  role: "ADMIN" | "EDITOR" | "USER";
  avatarUrl: string | null;
  lastSeenAt: string;
};

export function presenceCutoff(now = new Date()) {
  return new Date(now.getTime() - PRESENCE_ACTIVE_MS);
}

export function isPresenceActive(lastSeenAt: Date | string | null | undefined, now = new Date()) {
  if (!lastSeenAt) return false;
  const seen = typeof lastSeenAt === "string" ? new Date(lastSeenAt) : lastSeenAt;
  if (Number.isNaN(seen.getTime())) return false;
  return seen.getTime() >= presenceCutoff(now).getTime();
}

export function shouldTouchPresence(
  lastSeenAt: Date | string | null | undefined,
  now = new Date(),
) {
  if (!lastSeenAt) return true;
  const seen = typeof lastSeenAt === "string" ? new Date(lastSeenAt) : lastSeenAt;
  if (Number.isNaN(seen.getTime())) return true;
  return now.getTime() - seen.getTime() >= PRESENCE_TOUCH_THROTTLE_MS;
}
