import { cache } from "react";

const UA_META = "facebookexternalhit/1.1";
const UA_BROWSER =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";
const FETCH_TIMEOUT_MS = 12000;
const REVALIDATE_SECONDS = 3600;

export type InstagramPost = {
  shortcode: string;
  url: string;
  imageUrl: string;
  caption: string;
  username: string;
};

export function decodeHtmlEntities(value: string): string {
  let current = value;
  for (let pass = 0; pass < 2; pass += 1) {
    current = current
      .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
      .replace(/&#(\d+);/g, (_, num) => String.fromCodePoint(Number(num)))
      .replace(/&quot;/g, '"')
      .replace(/&#039;/g, "'")
      .replace(/&apos;/g, "'")
      .replace(/&nbsp;/g, " ")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&amp;/g, "&");
  }
  return current;
}

export function instagramUsernameFromUrl(url: string): string | null {
  const trimmed = url.trim();
  if (!trimmed || trimmed === "#") return null;
  try {
    const parsed = new URL(trimmed.startsWith("http") ? trimmed : `https://${trimmed}`);
    const segment = parsed.pathname.split("/").filter(Boolean)[0];
    if (!segment || ["p", "reel", "reels", "stories", "explore", "accounts"].includes(segment)) {
      return null;
    }
    return segment.replace(/^@/, "");
  } catch {
    return null;
  }
}

async function fetchHtml(url: string, userAgent: string): Promise<string | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      headers: {
        "User-Agent": userAgent,
        Accept: "text/html,application/xhtml+xml",
      },
      signal: controller.signal,
      next: {
        revalidate: process.env.NODE_ENV === "development" ? 60 : REVALIDATE_SECONDS,
      },
    });
    if (!res.ok) return null;
    return await res.text();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function fetchInstagramHtml(url: string): Promise<string | null> {
  return (await fetchHtml(url, UA_META)) ?? (await fetchHtml(url, UA_BROWSER));
}

export function parseOgMeta(html: string) {
  const read = (property: string) => {
    const match = html.match(new RegExp(`property="${property}" content="([^"]+)"`, "i"));
    return match?.[1] ? decodeHtmlEntities(match[1]) : null;
  };
  return {
    image: read("og:image"),
    title: read("og:title"),
    description: read("og:description"),
  };
}

export function extractCaption(raw: string | null | undefined): string {
  if (!raw) return "";
  const decoded = decodeHtmlEntities(raw).trim();
  const quoted = decoded.match(/:\s*"([\s\S]+)"\.?\s*$/);
  if (quoted?.[1]) return quoted[1].trim();
  const plainMatch = decoded.match(/:\s*"?([\s\S]+?)"?\.?\s*$/);
  if (plainMatch?.[1]) return plainMatch[1].trim();
  return decoded;
}

export function findLatestShortcode(profileHtml: string): string | null {
  const match = profileHtml.match(/\/p\/([A-Za-z0-9_-]{8,15})/);
  return match?.[1] ?? null;
}

function unescapeInstagramUrl(raw: string) {
  return decodeHtmlEntities(
    raw
      .replace(/\\u0026/gi, "&")
      .replace(/\\u0025/gi, "%")
      .replace(/\\\//g, "/"),
  );
}

function isProfilePictureUrl(url: string) {
  return /profile_pic/i.test(url) || /\/t51\.2885-19\//.test(url);
}

function isCroppedInstagramUrl(url: string) {
  try {
    const stp = new URL(url).searchParams.get("stp") ?? "";
    return /(?:^|_)c\d+\./i.test(stp);
  } catch {
    return /[?&]stp=c\d+/i.test(url);
  }
}

function mediaFileName(url: string) {
  try {
    return new URL(url).pathname.split("/").pop() ?? null;
  } catch {
    return null;
  }
}

function extractInstagramMediaUrls(html: string) {
  const normalized = html
    .replace(/\\u0026/gi, "&")
    .replace(/\\u0025/gi, "%")
    .replace(/\\\//g, "/");
  return [...normalized.matchAll(/https:\/\/(?:scontent|instagram)[^"'\\\s<>]+/gi)].map((match) =>
    unescapeInstagramUrl(match[0]),
  );
}

/** og:image kare kırpımdır; aynı dosyanın kırpılmamış imzalı adresini seçer. */
export function findFullPostImage(postHtml: string, ogImage: string | null): string | null {
  const fileName = ogImage ? mediaFileName(ogImage) : null;
  const candidates = extractInstagramMediaUrls(postHtml).filter((url) => {
    if (isProfilePictureUrl(url) || isCroppedInstagramUrl(url)) return false;
    return fileName ? url.includes(fileName) : /\/t51\.82787-15\//.test(url);
  });
  return (
    candidates.find((url) => /[?&]stp=dst-jpg_e35_tt6(?:&|$)/.test(url)) ??
    candidates.find((url) => /s640x640|p640x640|s750x750/.test(url)) ??
    candidates[0] ??
    null
  );
}

/** Profil fotoğrafını atlayıp ilk paylaşım önizlemesini alır. */
export function findFirstFeedThumbnail(profileHtml: string): string | null {
  const matches = [
    ...profileHtml.matchAll(/https:\\\/\\\/scontent[^"']+/g),
    ...profileHtml.matchAll(/https:\/\/scontent[^"'\s]+/g),
  ];
  for (const match of matches) {
    const url = unescapeInstagramUrl(match[0]);
    if (!isProfilePictureUrl(url)) return url;
  }
  return null;
}

export function pickImageUrl(
  profileHtml: string,
  ogImage: string | null,
  postHtml?: string | null,
): string | null {
  const fullPostImage = postHtml ? findFullPostImage(postHtml, ogImage) : null;
  if (fullPostImage) return fullPostImage;
  if (ogImage && !isProfilePictureUrl(ogImage) && !isCroppedInstagramUrl(ogImage)) {
    return unescapeInstagramUrl(ogImage);
  }
  const feedThumb = findFirstFeedThumbnail(profileHtml);
  if (feedThumb && !isCroppedInstagramUrl(feedThumb)) return feedThumb;
  if (ogImage && !isProfilePictureUrl(ogImage)) return unescapeInstagramUrl(ogImage);
  return feedThumb;
}

export const getLatestInstagramPost = cache(
  async (profileUrl: string): Promise<InstagramPost | null> => {
    const username = instagramUsernameFromUrl(profileUrl);
    if (!username) return null;

    const profileHtml = await fetchInstagramHtml(`https://www.instagram.com/${username}/`);
    if (!profileHtml) return null;

    const shortcode = findLatestShortcode(profileHtml);
    if (!shortcode) return null;

    const postUrl = `https://www.instagram.com/p/${shortcode}/`;
    const postHtml = await fetchInstagramHtml(postUrl);
    const og = postHtml ? parseOgMeta(postHtml) : { image: null, title: null, description: null };
    const imageUrl = pickImageUrl(profileHtml, og.image, postHtml);
    if (!imageUrl) return null;

    return {
      shortcode,
      url: postUrl,
      imageUrl,
      caption: extractCaption(og.description ?? og.title),
      username,
    };
  },
);
