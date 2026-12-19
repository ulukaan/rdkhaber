/** Eski WordPress ve mutlak site adreslerini aynı kökene çevirir. */

const SITE_UPLOAD =
  /^(?:https?:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?|(?:https?:)?\/\/(?:www\.)?duzceradikal\.com)(\/uploads\/[^?#]+)/i;

const WP_UPLOAD =
  /^(?:https?:)?\/\/(?:www\.)?(?:duzceradikal\.com|(?:[a-z0-9-]+\.)*hostingersite\.com)\/wp-content\/uploads\/([^?#]+)/i;

function safeRelative(path: string) {
  const cleaned = path.replace(/\\/g, "/").replace(/^\/+/, "");
  if (!cleaned || cleaned.includes("..")) return null;
  return cleaned;
}

/** Kapak, galeri ve içerik görselleri için tarayıcıda açılacak yolu döndürür. */
export function resolvePublicMediaUrl(src?: string | null) {
  if (!src) return null;
  const trimmed = src.trim();
  if (!trimmed) return null;

  if (
    trimmed.startsWith("/uploads/") ||
    trimmed.startsWith("/brand/") ||
    trimmed.startsWith("/reklam/") ||
    trimmed.startsWith("/partiler/") ||
    trimmed.startsWith("/wp-content/uploads/")
  ) {
    return trimmed.split("#")[0] ?? trimmed;
  }

  const local = trimmed.match(SITE_UPLOAD);
  if (local?.[1]) return local[1];

  const wp = trimmed.match(WP_UPLOAD);
  if (wp?.[1]) {
    let decoded = wp[1];
    try {
      decoded = decodeURIComponent(wp[1]);
    } catch {
      decoded = wp[1];
    }
    const rel = safeRelative(decoded);
    if (rel) return `/wp-content/uploads/${rel}`;
  }

  return trimmed;
}

export function rewriteHtmlMediaUrls(html: string) {
  return html.replace(
    /(<img\b[^>]*\bsrc=["'])([^"']+)(["'])/gi,
    (_full, prefix: string, src: string, suffix: string) =>
      `${prefix}${resolvePublicMediaUrl(src) ?? src}${suffix}`,
  );
}
