import { describe, expect, it } from "vitest";
import { sanitizeArticleHtml } from "@/lib/article-html";

describe("sanitizeArticleHtml", () => {
  it("keeps local upload images and rewrites WordPress hosts", () => {
    const html = sanitizeArticleHtml(
      '<p><img src="/uploads/a.webp" alt="yerel"></p><p><img src="https://darkslategrey-kudu-152481.hostingersite.com/wp-content/uploads/2026/08/b.jpg" alt="wp"></p>',
    );
    expect(html).toContain('src="/uploads/a.webp"');
    expect(html).toContain('src="/wp-content/uploads/2026/08/b.jpg"');
  });
});
