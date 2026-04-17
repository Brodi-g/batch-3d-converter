import { app, BrowserWindow, dialog, ipcMain, shell } from "electron";
import * as path from "path";
import * as fs from "fs";
import { scanModels } from "./scan";
import { runConversion, type OutputFormat } from "./convert";

let mainWindow: BrowserWindow | null = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 920,
    height: 720,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  const htmlPath = path.join(__dirname, "..", "renderer", "index.html");
  mainWindow.loadFile(htmlPath);
  mainWindow.on("closed", () => {
    mainWindow = null;
  });
}

app.whenReady().then(() => {
  createWindow();
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});

ipcMain.handle("select-folder", async () => {
  const r = await dialog.showOpenDialog(mainWindow!, {
    properties: ["openDirectory"],
  });
  if (r.canceled || !r.filePaths[0]) return null;
  return r.filePaths[0];
});

ipcMain.handle("select-output-dir", async () => {
  const r = await dialog.showOpenDialog(mainWindow!, {
    properties: ["openDirectory", "createDirectory"],
  });
  if (r.canceled || !r.filePaths[0]) return null;
  return r.filePaths[0];
});

ipcMain.handle(
  "scan",
  async (_e, root: string) => {
    if (!root || !fs.existsSync(root)) return { error: "Cartella non valida" };
    const models = scanModels(root);
    return { models };
  }
);

ipcMain.handle(
  "convert",
  async (
    _e,
    payload: {
      root: string;
      outputDir: string;
      outputFormat: OutputFormat;
      relPaths: string[];
    }
  ) => {
    const { root, outputDir, outputFormat, relPaths } = payload;
    const all = scanModels(root);
    const set = new Set(relPaths);
    const inputs = all.filter((m) => set.has(m.rel));
    if (inputs.length === 0) {
      return { ok: false, error: "Nessun file selezionato" };
    }

    const win = mainWindow;
    try {
      await runConversion(
        { root, outputDir, outputFormat, inputs },
        (p) => {
          win?.webContents.send("convert-progress", p);
        }
      );
      return { ok: true };
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      return { ok: false, error: message };
    }
  }
);

ipcMain.handle("open-path", async (_e, p: string) => {
  await shell.openPath(p);
});
