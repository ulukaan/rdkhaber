import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const root = path.resolve(__dirname, "../..");
const read = (file: string) => readFileSync(path.join(root, file), "utf8");

describe("demo seçim verisi", () => {
  it("kurulum ve deploy betikleri demo verisini çalıştırmaz", () => {
    expect(read("scripts/ensure-all-tables.mjs")).not.toContain("seed-demo-election");
    expect(read("scripts/deploy-hostinger-remote.sh")).not.toContain("seed-demo-election");

    const { scripts } = JSON.parse(read("package.json")) as { scripts: Record<string, string> };
    for (const name of ["postinstall", "build", "start", "db:ensure"]) {
      expect(scripts[name]).not.toContain("seed-demo-election");
    }
  });

  it("onay bayrağı olmadan veritabanına bağlanmadan, hatasız atlar", () => {
    const result = spawnSync(process.execPath, ["scripts/seed-demo-election.mjs"], {
      cwd: root,
      encoding: "utf8",
      // Erişilemeyen adres: kontrol kalkarsa bile gerçek bir veritabanına yazılmaz.
      env: { ...process.env, DATABASE_URL: "mysql://x:x@127.0.0.1:1/x" },
    });
    expect(result.status).toBe(0);
    expect(result.stdout).toContain("--confirm-demo");
    expect(result.stderr).toBe("");
  });
});
