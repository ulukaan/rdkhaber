import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import webpush from "web-push";

const { findMany, remove } = vi.hoisted(() => ({ findMany: vi.fn(), remove: vi.fn() }));

vi.mock("@/lib/prisma", () => ({
  prisma: { pushSubscription: { findMany, delete: remove } },
}));

import { getVapidPublicKey, sendPushToAll } from "@/lib/web-push";

describe("web-push", () => {
  beforeEach(() => {
    const keys = webpush.generateVAPIDKeys();
    vi.stubEnv("NEXT_PUBLIC_VAPID_PUBLIC_KEY", "");
    vi.stubEnv("VAPID_PUBLIC_KEY", keys.publicKey);
    vi.stubEnv("VAPID_PRIVATE_KEY", keys.privateKey);
    vi.stubEnv("VAPID_SUBJECT", "mailto:test@example.com");
    findMany.mockResolvedValue([{ id: "s1", endpoint: "https://push.example/1", p256dh: "p", auth: "a" }]);
    remove.mockResolvedValue({});
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
    remove.mockReset();
  });

  function failWith(statusCode: number) {
    vi.spyOn(webpush, "sendNotification").mockRejectedValue(
      new webpush.WebPushError("hata", statusCode, {}, "", "https://push.example/1"),
    );
  }

  it("NEXT_PUBLIC anahtarı boşsa sunucu anahtarına düşer", () => {
    expect(getVapidPublicKey()).toBe(process.env.VAPID_PUBLIC_KEY);
  });

  it.each([404, 410])("%i dönen aboneliği siler", async (code) => {
    failWith(code);
    expect(await sendPushToAll({ title: "t", body: "b" })).toEqual({ sent: 0, failed: 1 });
    expect(remove).toHaveBeenCalledWith({ where: { id: "s1" } });
  });

  it.each([401, 429, 500])("%i hatasında aboneliği korur", async (code) => {
    failWith(code);
    expect(await sendPushToAll({ title: "t", body: "b" })).toEqual({ sent: 0, failed: 1 });
    expect(remove).not.toHaveBeenCalled();
  });

  it("ağ hatasında aboneliği korur", async () => {
    vi.spyOn(webpush, "sendNotification").mockRejectedValue(new Error("ECONNRESET"));
    await sendPushToAll({ title: "t", body: "b" });
    expect(remove).not.toHaveBeenCalled();
  });
});
