import { afterEach, describe, expect, it, vi } from "vitest";
import { verifyCronSecret, verifyN8nSecret } from "@/lib/security-tokens";
import { csvCell } from "@/lib/csv";
import { safeEqual } from "@/lib/timing-safe";

describe("verifyN8nSecret", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("N8N_API_KEY yoksa reddeder", () => {
    vi.stubEnv("N8N_API_KEY", "");
    vi.stubEnv("CRON_SECRET", "cron-secret-value-16");
    vi.stubEnv("AUTH_SECRET", "a".repeat(32));
    expect(verifyN8nSecret("Bearer anything-at-all-here")).toBe(false);
  });

  it("doğru anahtarı kabul eder", () => {
    vi.stubEnv("N8N_API_KEY", "n8n-live-key-value-24chr");
    expect(verifyN8nSecret("Bearer n8n-live-key-value-24chr")).toBe(true);
    expect(verifyN8nSecret("n8n-live-key-value-24chr")).toBe(true);
  });

  it("yanlış anahtarı reddeder", () => {
    vi.stubEnv("N8N_API_KEY", "n8n-live-key-value-24chr");
    expect(verifyN8nSecret("Bearer wrong-key-value-xxxxxx")).toBe(false);
  });
});

describe("verifyCronSecret", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("kısa veya eksik secret ile kapalı kalır", () => {
    vi.stubEnv("CRON_SECRET", "short");
    expect(verifyCronSecret("short")).toBe(false);
  });
});

describe("csvCell", () => {
  it("formül enjeksiyonunu nötralize eder", () => {
    expect(csvCell("=CMD()")).toBe("'=CMD()");
    expect(csvCell("+1+1")).toBe("'+1+1");
  });
});

describe("safeEqual", () => {
  it("eşit değerleri kabul eder", () => {
    expect(safeEqual("abc", "abc")).toBe(true);
    expect(safeEqual("abc", "abd")).toBe(false);
  });
});
