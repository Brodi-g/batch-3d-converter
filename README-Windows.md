# Batch 3D Converter — Windows

Guide for **building**, **installing**, and **using** the application on Windows.

---

## Prerequisites

- [Node.js](https://nodejs.org/) LTS (includes `npm`)
- Standard Node.js installation is sufficient for electron-builder on Windows

---

## Clone the repository

```powershell
git clone <repository-url>
cd batch-3d-converter
npm install
```

---

## Run from source (development)

Compile TypeScript and launch Electron:

```bash
npm start
```

(`npm start` runs `npm run build` automatically before launching Electron.)

---

## Build installers / portable executable

From the `batch-3d-converter` folder:

```bash
npm run dist:win
```

Output goes to **`release/windows/`**:

| Artifact | Description |
|----------|-------------|
| **NSIS installer** (`.exe`) | Guided setup, Start Menu shortcuts |
| **Portable** (`.exe`) | Single executable, no installation needed |

Exact file names depend on the version in `package.json`.

### Uncompressed build for quick testing

```bash
npm run pack
```

Generates an uncompressed app in **`release/unpacked/`** — useful for testing without a full installer.

---

## End-user installation

1. Download the **NSIS installer** or **portable executable** from the [Releases](../../releases) page.
2. Run the installer and follow the wizard, or extract and launch the portable.
3. On first launch, choose a **source folder** and an **output folder**, scan for models, select files, and start the conversion.

---

## Windows-specific notes

- **MTL paths** — the app recognizes absolute Windows paths such as `D:\Projects\...\Textures\...` and matches them to textures found in the selected folder.
- **Antivirus** — unsigned Electron applications may trigger a warning or slow down on the first launch. If you get a false positive, add an exception or consider [code signing](https://www.electron.build/code-signing) for public distribution.
- **FBX with external textures** — conversion uses Three.js; externally referenced textures may not embed correctly without a full browser context. Models with embedded textures work best.

---

## Troubleshooting

| Problem | Suggestion |
|---------|------------|
| `npm install` fails | Update Node.js to the latest LTS, delete `node_modules` and `package-lock.json`, then retry |
| `dist:win` build fails | Run the terminal as a normal user with Node.js in `PATH`; check electron-builder output |
| White screen / app does not start | Run `npm run build` first and verify that `dist/` exists; check the Electron dev console |

---

## Links

- [Main README](README.md)
- [Linux guide](README-Linux.md)
