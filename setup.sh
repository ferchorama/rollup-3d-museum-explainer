#!/usr/bin/env bash
# Setup for macOS / Linux / Git Bash (Windows PowerShell: setup.ps1).
#   bash path/to/<skill>/setup.sh [--gpu]
# Run it from the folder you work in: .venv goes there, never into the skill.
set -euo pipefail
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
for c in python3 python py; do   # first one that really runs (skips the Windows Store stub)
  if command -v "$c" >/dev/null 2>&1 && "$c" -c 'import sys; sys.exit(sys.version_info < (3, 10))' 2>/dev/null; then
    exec "$c" "$HERE/scripts/setup_env.py" "$@"
  fi
done
echo "setup: Python 3.10+ is required"; exit 1
