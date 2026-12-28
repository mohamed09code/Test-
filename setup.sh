#!/usr/bin/env bash
# Usage: ./setup.sh [--refs]   (--refs also clones open-source reference repos)
set -euo pipefail
cd "$(dirname "$0")"
command -v node >/dev/null || { echo "Install Node 22+ from https://nodejs.org"; exit 1; }
node -e "process.exit(+process.versions.node.split('.')[0] >= 22 ? 0 : 1)" || { echo "Node 22+ required"; exit 1; }
npm install
npm run check   # type-check + vehicle physics smoke test
npm run build   # production build
if [[ "${1:-}" == "--refs" ]]; then
  mkdir -p refs
  for r in mrdoob/three.js dimforge/rapier.js colyseus/colyseus tyrasd/osmtogeojson; do
    [[ -d refs/${r##*/} ]] || git clone --depth 1 "https://github.com/$r.git" "refs/${r##*/}"
  done
fi
echo "OK. Next: npm run map && npm run dev   (online server: npm run server)"
