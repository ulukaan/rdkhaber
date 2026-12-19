import { constants } from "fs";
import { access, copyFile, mkdir, readdir, readFile, stat, unlink, writeFile } from "fs/promises";
import { homedir } from "os";
import path from "path";

const MIME_BY_EXT: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
  mp4: "video/mp4",
  webm: "video/webm",
  svg: "image/svg+xml",
};

let cachedRoot: string | null = null;
let persistReady: Promise<void> | null = null;

function unique(paths: string[]) {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of paths) {
    const abs = path.resolve(item);
    if (seen.has(abs)) continue;
    seen.add(abs);
    out.push(abs);
  }
  return out;
}

function persistentCandidates() {
  const fromEnv = process.env.UPLOAD_DIR?.trim();
  const home = homedir();
  const roots: string[] = [];
  if (fromEnv) roots.push(path.resolve(fromEnv));
  roots.push(path.join(home, "domains", "duzceradikal.com", "rdkhaber-uploads"));
  roots.push(path.join(home, "rdkhaber-uploads"));
  roots.push(path.join(process.cwd(), "..", "..", "..", "rdkhaber-uploads"));
  roots.push(path.join(process.cwd(), "..", "rdkhaber-uploads"));
  roots.push(path.join(process.cwd(), "rdkhaber-uploads"));
  return unique(roots);
}

function publicUploadCandidates() {
  const home = homedir();
  return unique([
    path.join(process.cwd(), "public", "uploads"),
    path.join(process.cwd(), "uploads"),
    path.join(home, "domains", "duzceradikal.com", "public_html", "uploads"),
    path.join(home, "domains", "duzceradikal.com", "public_html", "rdkhaber", "public", "uploads"),
  ]);
}

function candidateRoots() {
  return unique([...persistentCandidates(), ...publicUploadCandidates()]);
}

function legacyWpRoots() {
  const home = homedir();
  const fromEnv = process.env.WP_UPLOAD_DIR?.trim();
  const roots: string[] = [];
  if (fromEnv) roots.push(path.resolve(fromEnv));
  roots.push(path.join(home, "domains", "duzceradikal.com", "public_html", "wp-content", "uploads"));
  roots.push(
    path.join(
      home,
      "domains",
      "darkslategrey-kudu-152481.hostingersite.com",
      "public_html",
      "wp-content",
      "uploads",
    ),
  );
  roots.push(path.join(home, "public_html", "wp-content", "uploads"));
  roots.push(path.join(process.cwd(), "..", "wp-content", "uploads"));
  roots.push(path.join(process.cwd(), "wp-content", "uploads"));
  const uploadDir = process.env.UPLOAD_DIR?.trim();
  if (uploadDir) roots.push(path.join(path.resolve(uploadDir), "wp-legacy"));
  return unique(roots);
}

async function isDirectory(dir: string) {
  try {
    const info = await stat(dir);
    return info.isDirectory();
  } catch {
    return false;
  }
}

async function canWrite(dir: string) {
  try {
    await mkdir(dir, { recursive: true });
    await access(dir, constants.W_OK);
    return true;
  } catch {
    return false;
  }
}

async function copyMissingTree(from: string, to: string) {
  let entries;
  try {
    entries = await readdir(from, { withFileTypes: true });
  } catch {
    return;
  }
  await mkdir(to, { recursive: true });
  for (const entry of entries) {
    const src = path.join(from, entry.name);
    const dest = path.join(to, entry.name);
    if (entry.isDirectory()) {
      await copyMissingTree(src, dest);
      continue;
    }
    if (!entry.isFile()) continue;
    try {
      await access(dest, constants.F_OK);
    } catch {
      try {
        await copyFile(src, dest);
      } catch {
        // kopyalanamazsa diğer köke bakmaya devam
      }
    }
  }
}

async function persistScatteredUploads(target: string) {
  for (const root of candidateRoots()) {
    if (path.resolve(root) === path.resolve(target)) continue;
    if (!(await isDirectory(root))) continue;
    await copyMissingTree(root, target);
  }
}

export async function getUploadRoot() {
  if (cachedRoot) return cachedRoot;
  for (const root of persistentCandidates()) {
    if (await canWrite(root)) {
      cachedRoot = root;
      persistReady ??= persistScatteredUploads(root);
      await persistReady;
      return root;
    }
  }
  for (const root of publicUploadCandidates()) {
    if (await canWrite(root)) {
      cachedRoot = root;
      return root;
    }
  }
  const fallback = path.join(process.cwd(), "public", "uploads");
  await mkdir(fallback, { recursive: true });
  cachedRoot = fallback;
  return fallback;
}

/** Tüm olası yükleme köklerini döndürür (eski dağılmış dosyalar için). */
export async function getAllUploadRoots() {
  const roots: string[] = [];
  for (const root of candidateRoots()) {
    if (await isDirectory(root)) {
      roots.push(root);
      continue;
    }
    if (await canWrite(root)) roots.push(root);
  }
  return roots;
}

/** `/uploads/foo/bar.jpg` → `foo/bar.jpg` */
export function relativeFromUploadUrl(urlPath: string) {
  const cleaned = urlPath.replace(/\\/g, "/").replace(/^\/+/, "");
  const withoutPrefix = cleaned.replace(/^uploads\/?/, "");
  const normalized = path.posix.normalize(withoutPrefix);
  if (!normalized || normalized === "." || normalized.startsWith("..")) return null;
  return normalized;
}

export function relativeFromWpUploadUrl(urlPath: string) {
  const cleaned = urlPath.replace(/\\/g, "/").replace(/^\/+/, "");
  const withoutPrefix = cleaned.replace(/^wp-content\/uploads\/?/, "");
  const normalized = path.posix.normalize(withoutPrefix);
  if (!normalized || normalized === "." || normalized.startsWith("..")) return null;
  return normalized;
}

export function mimeForUploadPath(rel: string) {
  const ext = path.extname(rel).slice(1).toLowerCase();
  return MIME_BY_EXT[ext] ?? "application/octet-stream";
}

async function readFromRoots(rel: string, roots: string[]) {
  const seen = new Set<string>();
  for (const root of roots) {
    const abs = path.resolve(/* turbopackIgnore: true */ root, rel);
    const rootAbs = path.resolve(/* turbopackIgnore: true */ root);
    if (!abs.startsWith(rootAbs + path.sep) && abs !== rootAbs) continue;
    if (seen.has(abs)) continue;
    seen.add(abs);
    try {
      const buffer = await readFile(/* turbopackIgnore: true */ abs);
      return { buffer, mime: mimeForUploadPath(rel) };
    } catch {
      // diğer kökte dene
    }
  }
  return null;
}

export async function writeUploadedFile(relativePath: string, buffer: Buffer) {
  const rel = relativeFromUploadUrl(`uploads/${relativePath.replace(/^\/+/, "")}`);
  if (!rel) throw new Error("Geçersiz yükleme yolu");
  const root = await getUploadRoot();
  const dest = path.join(/* turbopackIgnore: true */ root, rel);
  await mkdir(path.dirname(dest), { recursive: true });
  await writeFile(/* turbopackIgnore: true */ dest, buffer);
  return `/uploads/${rel}`;
}

export async function readUploadedFile(urlPath: string) {
  const rel = relativeFromUploadUrl(urlPath);
  if (!rel) return null;
  await getUploadRoot();
  return readFromRoots(rel, await getAllUploadRoots());
}

export async function readLegacyWpUpload(urlPath: string) {
  const rel = relativeFromWpUploadUrl(urlPath);
  if (!rel) return null;
  const roots = [];
  for (const root of legacyWpRoots()) {
    if (await isDirectory(root)) roots.push(root);
  }
  return readFromRoots(rel, roots);
}

export async function deleteUploadedFile(urlPath: string) {
  const rel = relativeFromUploadUrl(urlPath);
  if (!rel) return false;
  const roots = await getAllUploadRoots();
  const seen = new Set<string>();
  let deleted = false;
  for (const root of roots) {
    const abs = path.resolve(/* turbopackIgnore: true */ root, rel);
    const rootAbs = path.resolve(/* turbopackIgnore: true */ root);
    if (!abs.startsWith(rootAbs + path.sep) && abs !== rootAbs) continue;
    if (seen.has(abs)) continue;
    seen.add(abs);
    try {
      await unlink(/* turbopackIgnore: true */ abs);
      deleted = true;
    } catch {
      // dosya yoksa geç
    }
  }
  return deleted;
}
