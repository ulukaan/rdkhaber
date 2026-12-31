/** Sentry — yalnızca SENTRY_DSN tanımlıysa etkinleşir (@sentry/node). */
export async function registerSentry() {
  const dsn = process.env.SENTRY_DSN?.trim();
  if (!dsn) return;

  try {
    const Sentry = await import("@sentry/node");
    Sentry.init({
      dsn,
      tracesSampleRate: Number(process.env.SENTRY_TRACES_SAMPLE_RATE ?? "0.1"),
      environment: process.env.NODE_ENV,
    });
  } catch (error) {
    console.warn("[instrumentation] Sentry başlatılamadı:", error);
  }
}
