const path = require("path");
const fs = require("fs");
const { scanModels } = require("../dist/scan");
const { runConversion } = require("../dist/convert");

/** Cartella di esempio con modello Caravan (vedi ../../samples/caravan) */
const root = path.join(__dirname, "..", "..", "samples", "caravan");
const out = path.join(__dirname, "..", "..", "_test_glb_out");
fs.mkdirSync(out, { recursive: true });

const models = scanModels(root).filter((m) => m.kind === "obj");
console.log("OBJ files:", models.map((m) => m.rel));

runConversion(
  { root, outputDir: out, outputFormat: "glb", inputs: models },
  (p) => console.log(p)
)
  .then(() => console.log("OK →", out))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
