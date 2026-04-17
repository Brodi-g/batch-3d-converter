import * as fs from "fs";
import * as path from "path";

const IMAGE_EXT = new Set([
  ".png",
  ".jpg",
  ".jpeg",
  ".webp",
  ".tga",
  ".bmp",
  ".tif",
  ".tiff",
]);

export type TextureEntry = { abs: string; relFromRoot: string; segments: string[] };

/** Walk root and collect all image paths with metadata for fuzzy matching. */
export function buildTextureIndex(root: string): TextureEntry[] {
  const out: TextureEntry[] = [];
  const normRoot = path.normalize(root);

  function walk(dir: string) {
    let entries: fs.Dirent[];
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const e of entries) {
      const full = path.join(dir, e.name);
      if (e.isDirectory()) {
        walk(full);
      } else if (e.isFile()) {
        const ext = path.extname(e.name).toLowerCase();
        if (!IMAGE_EXT.has(ext)) continue;
        const relFromRoot = path.relative(normRoot, full);
        const segments = relFromRoot.split(path.sep).filter(Boolean);
        out.push({ abs: full, relFromRoot, segments });
      }
    }
  }

  walk(normRoot);
  return out;
}

/** Score how well a texture entry matches an original absolute/reference path string. */
function matchScore(originalRaw: string, entry: TextureEntry): number {
  const base = path.basename(originalRaw.replace(/\\/g, "/"));
  const normOrig = originalRaw.replace(/\\/g, "/").toLowerCase();
  let score = 0;
  if (entry.abs.endsWith(base) || entry.relFromRoot.replace(/\\/g, "/").endsWith(base)) {
    score += 100;
  }
  if (path.basename(entry.abs).toLowerCase() === base.toLowerCase()) {
    score += 50;
  }
  const origParts = normOrig.split("/").filter(Boolean);
  const entryLower = entry.segments.map((s) => s.toLowerCase());
  for (const p of origParts) {
    if (entryLower.some((s) => s.includes(p) || p.includes(s))) score += 2;
  }
  for (const seg of entry.segments) {
    if (normOrig.includes(seg.toLowerCase())) score += 3;
  }
  return score;
}

/**
 * Resolve a path from MTL (may be Windows absolute, relative, or broken).
 * Returns absolute path on disk, or null if not found.
 */
export function resolveTexturePath(
  root: string,
  rawPath: string,
  mtlDir: string,
  index: TextureEntry[]
): string | null {
  const trimmed = rawPath.trim().replace(/^["']|["']$/g, "");
  if (!trimmed) return null;

  const posix = trimmed.replace(/\\/g, "/");
  const tryPaths: string[] = [];

  /** Native absolute: /home/... on Linux, or \\?\ on Windows */
  if (path.isAbsolute(trimmed)) {
    tryPaths.push(trimmed);
  }

  /** Windows-style D:/... is NOT absolute on Linux — normalize to project-relative */
  const winAbs = posix.match(/^([a-zA-Z]):\/?(.*)$/);
  if (winAbs) {
    const tail = winAbs[2];
    const fromTextures = tail.match(/(?:^|\/)Textures\/(.+)$/i);
    if (fromTextures) {
      tryPaths.push(path.join(root, "Textures", fromTextures[1]));
    }
    const segs = tail.split("/").filter(Boolean);
    if (segs.length) {
      tryPaths.push(path.join(root, ...segs));
      tryPaths.push(path.join(root, "Textures", ...segs.slice(-2)));
      tryPaths.push(path.join(root, segs[segs.length - 1]));
    }
  }

  const relFromMtl = path.resolve(mtlDir, trimmed);
  tryPaths.push(relFromMtl);
  const relFromRoot = path.resolve(root, trimmed.replace(/^[\\/]+/, ""));
  tryPaths.push(relFromRoot);

  const texIdx = posix.toLowerCase().indexOf("/textures/");
  if (texIdx >= 0) {
    const after = posix.slice(texIdx + "/textures/".length);
    tryPaths.push(path.join(root, "Textures", after));
  }
  if (posix.startsWith("Textures/") || posix.startsWith("textures/")) {
    tryPaths.push(path.join(root, posix));
  }

  const parts = posix.split("/").filter(Boolean);
  if (parts.length) {
    tryPaths.push(path.join(root, ...parts));
    tryPaths.push(path.join(root, "Textures", ...parts.slice(-2)));
    tryPaths.push(path.join(root, parts[parts.length - 1]));
  }

  for (const p of tryPaths) {
    try {
      if (fs.existsSync(p) && fs.statSync(p).isFile()) return path.resolve(p);
    } catch {
      /* ignore */
    }
  }

  const base = path.basename(posix);
  const sameName = index.filter(
    (e) => path.basename(e.abs).toLowerCase() === base.toLowerCase()
  );
  if (sameName.length === 1) return sameName[0].abs;

  if (sameName.length > 1) {
    let best = sameName[0];
    let bestScore = matchScore(trimmed, sameName[0]);
    for (let i = 1; i < sameName.length; i++) {
      const s = matchScore(trimmed, sameName[i]);
      if (s > bestScore) {
        bestScore = s;
        best = sameName[i];
      }
    }
    return best.abs;
  }

  return null;
}
