/** @typedef {{ abs: string, kind: string, rel: string }} FoundModel */

const $ = (id) => document.getElementById(id);

const srcPath = $("srcPath");
const outPath = $("outPath");
const format = $("format");
const btnSrc = $("btnSrc");
const btnOut = $("btnOut");
const btnScan = $("btnScan");
const btnSelectAll = $("btnSelectAll");
const btnClear = $("btnClear");
const btnConvert = $("btnConvert");
const btnOpenOut = $("btnOpenOut");
const fileList = $("fileList");
const countEl = $("count");
const logEl = $("log");

/** @type {FoundModel[]} */
let models = [];
/** @type {Set<string>} */
let selected = new Set();

function log(line, isError) {
  const span = document.createElement("span");
  if (isError) span.className = "err";
  span.textContent = line + "\n";
  logEl.appendChild(span);
  logEl.scrollTop = logEl.scrollHeight;
}

function clearLog() {
  logEl.textContent = "";
}

function updateUi() {
  const hasSrc = !!srcPath.value;
  btnScan.disabled = !hasSrc;
  const hasModels = models.length > 0;
  btnSelectAll.disabled = !hasModels;
  btnClear.disabled = !hasModels;
  const hasSel = selected.size > 0;
  const hasOut = !!outPath.value;
  btnConvert.disabled = !hasSel || !hasOut;
  btnOpenOut.disabled = !hasOut;
  countEl.textContent = hasModels
    ? `${models.length} file(s) · ${selected.size} selected`
    : "";
}

function renderList() {
  fileList.innerHTML = "";
  for (const m of models) {
    const row = document.createElement("div");
    row.className = "file-item";
    const cb = document.createElement("input");
    cb.type = "checkbox";
    cb.checked = selected.has(m.rel);
    cb.addEventListener("change", () => {
      if (cb.checked) selected.add(m.rel);
      else selected.delete(m.rel);
      updateUi();
    });
    const kind = document.createElement("span");
    kind.className = "kind";
    kind.textContent = m.kind;
    const rel = document.createElement("span");
    rel.className = "rel";
    rel.textContent = m.rel;
    row.appendChild(cb);
    row.appendChild(kind);
    row.appendChild(rel);
    fileList.appendChild(row);
  }
}

btnSrc.addEventListener("click", async () => {
  const p = await window.api.selectFolder();
  if (p) {
    srcPath.value = p;
    models = [];
    selected = new Set();
    renderList();
    updateUi();
  }
});

btnOut.addEventListener("click", async () => {
  const p = await window.api.selectOutputDir();
  if (p) {
    outPath.value = p;
    updateUi();
  }
});

btnScan.addEventListener("click", async () => {
  clearLog();
  log("Scanning…");
  const r = await window.api.scan(srcPath.value);
  if (r.error) {
    log(r.error, true);
    models = [];
    selected = new Set();
    renderList();
    updateUi();
    return;
  }
  models = r.models || [];
  selected = new Set(models.map((m) => m.rel));
  renderList();
  log(`Found ${models.length} model(s).`);
  updateUi();
});

btnSelectAll.addEventListener("click", () => {
  selected = new Set(models.map((m) => m.rel));
  renderList();
  updateUi();
});

btnClear.addEventListener("click", () => {
  selected = new Set();
  renderList();
  updateUi();
});

btnConvert.addEventListener("click", async () => {
  clearLog();
  const relPaths = [...selected];
  const unsub = window.api.onConvertProgress((p) => {
    if (p.phase === "start") log(`Converting ${p.total} file(s)…`);
    else if (p.phase === "file")
      log(`[${p.index}/${p.total}] ${p.file} ${p.message || ""}`);
    else if (p.phase === "done") log("Done.");
    else if (p.phase === "error") log(p.message || "Error", true);
  });

  btnConvert.disabled = true;
  const res = await window.api.convert({
    root: srcPath.value,
    outputDir: outPath.value,
    outputFormat: format.value,
    relPaths,
  });
  unsub();
  btnConvert.disabled = false;
  updateUi();

  if (res.ok) {
    log("All files written to: " + outPath.value);
  } else {
    log(res.error || "Unknown error", true);
  }
});

btnOpenOut.addEventListener("click", async () => {
  if (outPath.value) await window.api.openPath(outPath.value);
});

updateUi();
