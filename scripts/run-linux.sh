#!/usr/bin/env bash
# Avvio da sorgente su qualsiasi Linux con Node.js 18+ (Arch, Debian, Fedora, …)
set -euo pipefail
DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$DIR"

if ! command -v npm >/dev/null 2>&1; then
  echo "Node.js/npm non trovati. Esempi:" >&2
  echo "  Arch:    sudo pacman -S nodejs npm" >&2
  echo "  Debian: sudo apt install nodejs npm" >&2
  echo "  Fedora: sudo dnf install nodejs npm" >&2
  exit 1
fi

if [[ ! -d node_modules ]]; then
  npm install
fi

npm run build
exec npx electron .
