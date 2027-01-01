import webpush from "web-push";
import { prisma } from "@/lib/prisma";
import { getSiteUrl } from "@/lib/site-url";

function vapidConfigured() {
  return Boolean(
    process.env.VAPID_PUBLIC_KEY?.trim() &&
      process.env.VAPID_PRIVATE_KEY?.trim() &&
      process.env.VAPID_SUBJECT?.trim(),
  );
}

export function isWebPushEnabled() {
  return vapidConfigured() && Boolean(getVapidPublicKey());
}

function configureVapid() {
  if (!vapidConfigured()) {
    if (process.env.NODE_ENV === "production") {
      console.warn("[web-push] VAPID anahtarları eksik — son dakika bildirimi kapalı");
    }
    return false;
  }
  webpush.setVapidDetails(
    process.env.VAPID_SUBJECT!.trim(),
    process.env.VAPID_PUBLIC_KEY!.trim(),
    process.env.VAPID_PRIVATE_KEY!.trim(),
  );
  return true;
}

export function getVapidPublicKey() {
  return process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY?.trim() || process.env.VAPID_PUBLIC_KEY?.trim() || "";
}

export async function sendPushToAll(payload: {
  title: string;
  body: string;
  url?: string;
}) {
  if (!configureVapid()) return { sent: 0, failed: 0, skipped: true as const };

  const subs = await prisma.pushSubscription.findMany({ take: 5000 });
  let sent = 0;
  let failed = 0;
  const data = JSON.stringify({
    title: payload.title.slice(0, 120),
    body: payload.body.slice(0, 240),
    url: payload.url ?? "/",
  });

  await Promise.all(
    subs.map(async (sub) => {
      try {
        await webpush.sendNotification(
          {
            endpoint: sub.endpoint,
            keys: { p256dh: sub.p256dh, auth: sub.auth },
          },
          data,
        );
        sent += 1;
      } catch (error) {
        failed += 1;
        // Yalnızca kalıcı olarak geçersiz abonelikleri sil; geçici hatada abone kaybolmasın.
        const statusCode = error instanceof webpush.WebPushError ? error.statusCode : undefined;
        if (statusCode === 404 || statusCode === 410) {
          await prisma.pushSubscription.delete({ where: { id: sub.id } }).catch(() => {});
        } else {
          console.error("[web-push] gönderim hatası", statusCode ?? error);
        }
      }
    }),
  );

  return { sent, failed };
}

export async function sendBreakingNewsPush(article: { title: string; slug: string }) {
  const siteUrl = getSiteUrl();
  return sendPushToAll({
    title: "Son dakika",
    body: article.title,
    url: `${siteUrl}/haber/${article.slug}`,
  });
}
