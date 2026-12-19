import { describe, expect, it } from "vitest";
import { relativeFromUploadUrl, relativeFromWpUploadUrl } from "@/lib/upload-path";

describe("relativeFromUploadUrl", () => {
  it("strips the uploads prefix", () => {
    expect(relativeFromUploadUrl("/uploads/bot/a.webp")).toBe("bot/a.webp");
  });

  it("rejects path traversal", () => {
    expect(relativeFromUploadUrl("/uploads/../secret.txt")).toBeNull();
  });
});

describe("relativeFromWpUploadUrl", () => {
  it("keeps dated WordPress paths", () => {
    expect(relativeFromWpUploadUrl("/wp-content/uploads/2026/08/a.jpg")).toBe("2026/08/a.jpg");
  });

  it("rejects path traversal", () => {
    expect(relativeFromWpUploadUrl("/wp-content/uploads/../../etc/passwd")).toBeNull();
  });
});
