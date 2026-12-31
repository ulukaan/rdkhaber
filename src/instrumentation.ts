/** Sentry yalnızca Node.js runtime'da yüklenir; Edge/middleware derlemesi @sentry/node görmez. */
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { registerSentry } = await import("./instrumentation-node");
    await registerSentry();
  }
}
