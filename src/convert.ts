import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import obj2gltf from "obj2gltf";
import { NodeIO } from "@gltf-transform/core";
import * as THREE from "three";
import { FBXLoader } from "three/examples/jsm/loaders/FBXLoader.js";
import { STLLoader } from "three/examples/jsm/loaders/STLLoader.js";
import { GLTFExporter } from "three/examples/jsm/exporters/GLTFExporter.js";
import type { FoundModel } from "./scan";
import { resolveMtlForObj, rewriteObjMtllib } from "./scan";
import { buildTextureIndex, type TextureEntry } from "./textureIndex";
import { patchMtlContent } from "./patchMtl";

export type OutputFormat = "glb" | "gltf";

export interface ConvertOptions {
  root: string;
  outputDir: string;
  outputFormat: OutputFormat;
  inputs: FoundModel[];
}

export interface ConvertProgress {
  phase: "start" | "file" | "done" | "error";
  index?: number;
  total?: number;
  file?: string;
  message?: string;
}

type ProgressCb = (p: ConvertProgress) => void;

function ensureDir(d: string) {
  fs.mkdirSync(d, { recursive: true });
}

function outputBasename(inputAbs: string, format: OutputFormat): string {
  const base = path.basename(inputAbs, path.extname(inputAbs));
  return `${base}.${format}`;
}

async function convertObjToGltf(
  root: string,
  objPath: string,
  textureIndex: TextureEntry[],
  workDir: string,
  outputAbs: string,
  binary: boolean
): Promise<void> {
  const mtlPath = resolveMtlForObj(objPath);
  const objBase = "batch_convert.obj";
  const mtlBase = "batch_convert.mtl";
  const workObj = path.join(workDir, objBase);
  const workMtl = path.join(workDir, mtlBase);

  let objContent = fs.readFileSync(objPath, "utf8");
  objContent = rewriteObjMtllib(objContent, mtlBase);
  fs.writeFileSync(workObj, objContent, "utf8");

  if (mtlPath && fs.existsSync(mtlPath)) {
    const mtlDir = path.dirname(mtlPath);
    const rawMtl = fs.readFileSync(mtlPath, "utf8");
    const patched = patchMtlContent(root, mtlDir, rawMtl, textureIndex);
    fs.writeFileSync(workMtl, patched, "utf8");
  } else {
    fs.writeFileSync(workMtl, "newmtl default\n", "utf8");
  }

  const result = await obj2gltf(workObj, {
    binary,
    separate: false,
  });

  if (binary) {
    const buf = result as ArrayBuffer;
    fs.writeFileSync(outputAbs, Buffer.from(buf));
  } else {
    fs.writeFileSync(outputAbs, JSON.stringify(result, null, 2), "utf8");
  }
}

function fbxResourceBaseDir(fbxPath: string): string {
  const d = path.dirname(fbxPath);
  const withSep = d.endsWith(path.sep) ? d : d + path.sep;
  return withSep.replace(/\\/g, "/");
}

async function loadFbxInNode(fbxPath: string): Promise<THREE.Group> {
  const buffer = fs.readFileSync(fbxPath);
  const loader = new FBXLoader();
  const arrayBuffer = buffer.buffer.slice(
    buffer.byteOffset,
    buffer.byteOffset + buffer.byteLength
  ) as ArrayBuffer;
  return loader.parse(arrayBuffer, fbxResourceBaseDir(fbxPath)) as THREE.Group;
}

async function convertFbxToGlb(fbxPath: string, outputAbs: string): Promise<void> {
  const group = await loadFbxInNode(fbxPath);
  const exporter = new GLTFExporter();
  const wantBinary = outputAbs.toLowerCase().endsWith(".glb");
  const result = await exporter.parseAsync(group, { binary: wantBinary });
  if (wantBinary) {
    fs.writeFileSync(outputAbs, Buffer.from(result as ArrayBuffer));
  } else {
    fs.writeFileSync(outputAbs, JSON.stringify(result, null, 2), "utf8");
  }
}

async function convertStlToGlb(stlPath: string, outputAbs: string): Promise<void> {
  const buffer = fs.readFileSync(stlPath);
  const loader = new STLLoader();
  const arrayBuffer = buffer.buffer.slice(
    buffer.byteOffset,
    buffer.byteOffset + buffer.byteLength
  ) as ArrayBuffer;
  const geom = loader.parse(arrayBuffer);
  geom.computeVertexNormals();
  const mesh = new THREE.Mesh(
    geom,
    new THREE.MeshStandardMaterial({ color: 0xaaaaaa, metalness: 0.2, roughness: 0.8 })
  );
  const scene = new THREE.Scene();
  scene.add(mesh);
  const exporter = new GLTFExporter();
  const wantBinary = outputAbs.toLowerCase().endsWith(".glb");
  const result = await exporter.parseAsync(scene, { binary: wantBinary });
  if (wantBinary) {
    fs.writeFileSync(outputAbs, Buffer.from(result as ArrayBuffer));
  } else {
    fs.writeFileSync(outputAbs, JSON.stringify(result, null, 2), "utf8");
  }
}

async function copyOrRewriteGltf(inputPath: string, outputAbs: string): Promise<void> {
  const io = new NodeIO();
  const doc = await io.read(inputPath);
  await io.write(outputAbs, doc);
}

export async function runConversion(
  opts: ConvertOptions,
  onProgress: ProgressCb
): Promise<void> {
  const { root, outputDir, outputFormat, inputs } = opts;
  const binary = outputFormat === "glb";
  ensureDir(outputDir);
  const textureIndex = buildTextureIndex(root);

  const total = inputs.length;
  onProgress({ phase: "start", total });

  for (let i = 0; i < inputs.length; i++) {
    const m = inputs[i];
    const outName = outputBasename(m.abs, outputFormat);
    const outputAbs = path.join(outputDir, outName);

    onProgress({
      phase: "file",
      index: i + 1,
      total,
      file: m.rel,
      message: `→ ${outName}`,
    });

    const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "b3d-"));

    try {
      switch (m.kind) {
        case "obj":
          await convertObjToGltf(root, m.abs, textureIndex, workDir, outputAbs, binary);
          break;
        case "fbx":
          await convertFbxToGlb(m.abs, outputAbs);
          break;
        case "stl":
          await convertStlToGlb(m.abs, outputAbs);
          break;
        case "gltf":
        case "glb":
          await copyOrRewriteGltf(m.abs, outputAbs);
          break;
        default:
          throw new Error(`Unsupported kind: ${m.kind}`);
      }
    } finally {
      try {
        fs.rmSync(workDir, { recursive: true, force: true });
      } catch {
        /* ignore */
      }
    }
  }

  onProgress({ phase: "done", total });
}
