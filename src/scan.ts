import * as fs from "fs";
import * as path from "path";

export type ModelKind = "obj" | "fbx" | "gltf" | "glb" | "stl";

export interface FoundModel {
  abs: string;
  kind: ModelKind;
  rel: string;
}

const EXT_MAP: Record<string, ModelKind> = {
  ".obj": "obj",
  ".fbx": "fbx",
  ".gltf": "gltf",
  ".glb": "glb",
  ".stl": "stl",
};

export function scanModels(root: string): FoundModel[] {
  const out: FoundModel[] = [];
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
        const kind = EXT_MAP[ext];
        if (kind) {
          out.push({
            abs: full,
            kind,
            rel: path.relative(normRoot, full),
          });
        }
      }
    }
  }

  walk(normRoot);
  out.sort((a, b) => a.rel.localeCompare(b.rel));
  return out;
}

/**
 * Find the MTL file for an OBJ: mtllib line, or same-stem, or single .mtl in folder.
 */
export function resolveMtlForObj(objPath: string): string | null {
  const dir = path.dirname(objPath);
  let content: string;
  try {
    content = fs.readFileSync(objPath, "utf8");
  } catch {
    return null;
  }
  const mtllibMatch = content.match(/^\s*mtllib\s+(.+?)\s*$/m);
  const statedName = mtllibMatch ? mtllibMatch[1].trim() : "";
  if (statedName) {
    const statedPath = path.join(dir, statedName);
    if (fs.existsSync(statedPath)) return statedPath;
  }
  const stem = path.basename(objPath, path.extname(objPath));
  const byStem = path.join(dir, stem + ".mtl");
  if (fs.existsSync(byStem)) return byStem;

  let mtlFiles: string[] = [];
  try {
    mtlFiles = fs
      .readdirSync(dir)
      .filter((f) => f.toLowerCase().endsWith(".mtl"))
      .map((f) => path.join(dir, f));
  } catch {
    return null;
  }
  if (mtlFiles.length === 1) return mtlFiles[0];
  const lowerStem = stem.toLowerCase();
  const partial = mtlFiles.filter((p) => {
    const b = path.basename(p, ".mtl").toLowerCase();
    return b === lowerStem || lowerStem.includes(b) || b.includes(lowerStem);
  });
  if (partial.length === 1) return partial[0];
  return null;
}

/** Rewrite mtllib line in OBJ content to point to mtlFileName (basename only). */
export function rewriteObjMtllib(objContent: string, mtlBasename: string): string {
  return objContent.replace(/^\s*mtllib\s+.+$/m, `mtllib ${mtlBasename}`);
}
