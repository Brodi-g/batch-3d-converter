# Batch 3D Converter — Linux

Guide for **Arch**, **Debian/Ubuntu**, **Fedora**, and other **x86_64** distributions, including running the app directly from source.

---

## Prerequisites

- **Node.js** 18+ and **npm**

  | Distribution | Install command |
  |--------------|-----------------|
  | Arch / Manjaro | `sudo pacman -S nodejs npm` |
  | Debian / Ubuntu | `sudo apt update && sudo apt install nodejs npm` |
  | Fedora | `sudo dnf install nodejs npm` |
  | openSUSE | `sudo zypper install nodejs npm` |

---

## Clone the repository

```bash
git clone <repository-url>
cd batch-3d-converter
npm install
```

---

## Run from source (development)

**Option A — npm**

```bash
npm start
```

**Option B — dedicated script**

```bash
chmod +x scripts/run-linux.sh
./scripts/run-linux.sh
```

Or:

```bash
npm run dev:linux
```

The script installs dependencies if `node_modules` is missing, compiles TypeScript, and launches Electron.

---

## Build installation packages

```bash
npm run dist:linux
```

All packages are placed in **`release/linux/`** (x64). Depending on the tools available (electron-builder uses **fpm** for deb/rpm/pacman), the following may be generated:

| File | Usage |
|------|-------|
| `*.AppImage` | Universal — runs on most distributions. May require `libfuse2` on Ubuntu 22.04+. |
| `*.pkg.tar.zst` | Arch Linux: `sudo pacman -U ./Batch\ 3D\ Converter-*.pkg.tar.zst` |
| `*.deb` | Debian, Ubuntu, Mint, Pop!_OS: `sudo apt install ./batch-3d-converter_*.deb` |
| `*.rpm` | Fedora, RHEL, openSUSE: `sudo dnf install ./batch-3d-converter-*.rpm` |
| `*.tar.xz` | Portable archive — extract and run the `batch-3d-converter` executable |

Exact file names include version and architecture; adjust commands to match the actual files in `release/linux/`.

### Additional build commands

```bash
# Uncompressed app directory (quick test) → release/linux/
npm run dist:linux:dir

# AppImage only → release/linux/
npm run dist:linux:appimage
```

### Minimal environments

If `deb` / `rpm` / `pacman` builds fail due to missing fpm dependencies, use **AppImage** or **tar.xz**, or simply run from source with `./scripts/run-linux.sh`.

---

## AppImage and FUSE

Some distributions require additional packages to run AppImages. On Ubuntu 22.04+:

```bash
sudo apt install libfuse2
```

Alternatively, use the `.deb` or `.tar.xz` package.

---

## Wayland and X11

Electron supports both Wayland and X11 sessions. If you experience rendering issues, refer to the Electron documentation for your version to set the appropriate environment variables.

---

## Texture path notes

On Linux, Windows-style paths such as `D:/...` in `.mtl` files are not treated as absolute by Node.js. The application normalizes them and matches textures against the `Textures/` subdirectory and any images found recursively in the selected folder.

---

## Troubleshooting

| Problem | Suggestion |
|---------|------------|
| `npm: command not found` | Install Node.js via your distro's package manager or from [nodejs.org](https://nodejs.org/) |
| Package build fails | Use `npm run dist:linux:appimage` or `dist:linux:dir`; check electron-builder logs |
| Permission denied on AppImage | `chmod +x filename.AppImage` |

---

## Links

- [Main README](README.md)
- [Windows guide](README-Windows.md)
