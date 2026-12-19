import { describe, expect, it } from "vitest";
import { resolvePublicMediaUrl, rewriteHtmlMediaUrls } from "@/lib/media-url";

describe("resolvePublicMediaUrl", () => {
  it("keeps local upload paths", () => {
    expect(resolvePublicMediaUrl("/uploads/cover.webp")).toBe("/uploads/cover.webp");
  });

  it("strips the live site origin from upload urls", () => {
    expect(resolvePublicMediaUrl("https://duzceradikal.com/uploads/cover.webp")).toBe(
      "/uploads/cover.webp",
    );
    expect(resolvePublicMediaUrl("http://localhost:3000/uploads/cover.webp")).toBe(
      "/uploads/cover.webp",
    );
  });

  it("rewrites dead WordPress hosts to the local wp-content route", () => {
    expect(
      resolvePublicMediaUrl(
        "https://darkslategrey-kudu-152481.hostingersite.com/wp-content/uploads/2026/08/meta.jpg",
      ),
    ).toBe("/wp-content/uploads/2026/08/meta.jpg");
  });

  it("leaves unrelated remote images unchanged", () => {
    expect(resolvePublicMediaUrl("https://images.unsplash.com/photo.jpg")).toBe(
      "https://images.unsplash.com/photo.jpg",
    );
  });
});

describe("rewriteHtmlMediaUrls", () => {
  it("rewrites article body images", () => {
    const html =
      '<p><img src="https://darkslategrey-kudu-152481.hostingersite.com/wp-content/uploads/2025/09/a.jpg" alt="a"></p>';
    expect(rewriteHtmlMediaUrls(html)).toContain('src="/wp-content/uploads/2025/09/a.jpg"');
  });
});
