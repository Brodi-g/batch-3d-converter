import * as fs from "fs";
import * as path from "path";
import type { TextureEntry } from "./textureIndex";
import { resolveTexturePath } from "./textureIndex";

/** map_Kd, map_Bump -bm 1.0, map_Ns, map_refl, map_Ks, … */
function extractPathFromMapLine(line: string): { prefix: string; pathPart: string } | null {
  const trimmed = line.trimEnd();
  const m = trimmed.match(
    /^(map_[A-Za-z0-9_]+|bump|disp|decal|refl)(\s+-[a-zA-Z]+\s+[-\d.]+)*\s+(.+)$/i
  );
  if (!m) return null;
  const pathPart = m[3].trim();
  const pathStart = trimmed.lastIndexOf(pathPart);
  if (pathStart < 0) return null;
  const prefix = trimmed.slice(0, pathStart);
  return { prefix, pathPart };
}

export function patchMtlContent(
  root: string,
  mtlDir: string,
  content: string,
  index: TextureEntry[]
): string {
  const lines = content.split(/\r?\n/);
  const out: string[] = [];

  for (const line of lines) {
    const ex = extractPathFromMapLine(line);
    if (!ex) {
      out.push(line);
      continue;
    }
    const resolved = resolveTexturePath(root, ex.pathPart, mtlDir, index);
    if (resolved) {
      out.push(`${ex.prefix}${resolved}`);
    } else {
      out.push(line);
    }
  }

  return out.join("\n");
}

export function patchMtlFile(
  root: string,
  mtlPath: string,
  index: TextureEntry[],
  outputPath: string
): void {
  const mtlDir = path.dirname(mtlPath);
  const raw = fs.readFileSync(mtlPath, "utf8");
  const patched = patchMtlContent(root, mtlDir, raw, index);
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, patched, "utf8");
}
