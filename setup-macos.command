#!/bin/bash
set -euo pipefail
cd -- "$(dirname -- "$0")"
if [[ "$(uname -s)" != "Darwin" ]]; then
  echo 'This installer is for macOS. On Windows use setup-windows.ps1.'
  exit 1
fi
if ! command -v node >/dev/null 2>&1 || ! command -v npm >/dev/null 2>&1; then
  echo 'Install Node.js 24 (includes npm): https://nodejs.org/en/download'
  echo 'Then open a new Terminal and run this installer again.'
  exit 1
fi
exec node scripts/setup-team.mjs "$@"
