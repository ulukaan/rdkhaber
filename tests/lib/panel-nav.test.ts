import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { getPanelNav } from "@/lib/panel-nav";

describe("panel menüsü", () => {
  it.each(["ADMIN", "EDITOR"] as const)("%s menüsündeki her bağlantının sayfası var", (role) => {
    const hrefs = getPanelNav(role).flatMap((group) => group.items.map((item) => item.href));
    expect(new Set(hrefs).size).toBe(hrefs.length);
    for (const href of hrefs) {
      expect(existsSync(path.resolve(__dirname, `../../src/app${href}/page.tsx`)), href).toBe(true);
    }
  });
});
