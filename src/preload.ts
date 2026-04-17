import { contextBridge, ipcRenderer } from "electron";

export type ConvertProgress = {
  phase: "start" | "file" | "done" | "error";
  index?: number;
  total?: number;
  file?: string;
  message?: string;
};

contextBridge.exposeInMainWorld("api", {
  selectFolder: (): Promise<string | null> => ipcRenderer.invoke("select-folder"),
  selectOutputDir: (): Promise<string | null> =>
    ipcRenderer.invoke("select-output-dir"),
  scan: (root: string) => ipcRenderer.invoke("scan", root),
  convert: (payload: {
    root: string;
    outputDir: string;
    outputFormat: "glb" | "gltf";
    relPaths: string[];
  }) => ipcRenderer.invoke("convert", payload),
  openPath: (p: string) => ipcRenderer.invoke("open-path", p),
  onConvertProgress: (cb: (p: ConvertProgress) => void) => {
    const handler = (_: unknown, p: ConvertProgress) => cb(p);
    ipcRenderer.on("convert-progress", handler);
    return () => ipcRenderer.removeListener("convert-progress", handler);
  },
});
