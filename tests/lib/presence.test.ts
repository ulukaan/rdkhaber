import { describe, expect, it } from "vitest";
import {
  PRESENCE_ACTIVE_MS,
  PRESENCE_TOUCH_THROTTLE_MS,
  isPresenceActive,
  presenceCutoff,
  shouldTouchPresence,
} from "@/lib/presence-window";

describe("presence", () => {
  const now = new Date("2026-12-31T12:00:00.000Z");

  it("builds cutoff from the active window", () => {
    expect(presenceCutoff(now).getTime()).toBe(now.getTime() - PRESENCE_ACTIVE_MS);
  });

  it("treats a recent heartbeat as online", () => {
    const lastSeenAt = new Date(now.getTime() - 30_000);
    expect(isPresenceActive(lastSeenAt, now)).toBe(true);
  });

  it("expires users after the active window", () => {
    const lastSeenAt = new Date(now.getTime() - PRESENCE_ACTIVE_MS - 1);
    expect(isPresenceActive(lastSeenAt, now)).toBe(false);
  });

  it("ignores missing lastSeenAt", () => {
    expect(isPresenceActive(null, now)).toBe(false);
  });

  it("throttles writes inside the touch window", () => {
    const lastSeenAt = new Date(now.getTime() - PRESENCE_TOUCH_THROTTLE_MS + 1_000);
    expect(shouldTouchPresence(lastSeenAt, now)).toBe(false);
  });

  it("allows a write after the throttle window", () => {
    const lastSeenAt = new Date(now.getTime() - PRESENCE_TOUCH_THROTTLE_MS);
    expect(shouldTouchPresence(lastSeenAt, now)).toBe(true);
  });
});
