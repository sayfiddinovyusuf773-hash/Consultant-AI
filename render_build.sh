#!/usr/bin/env bash
set -euo pipefail

NODE_VER="${NODE_VERSION:-22.12.0}"

if ! command -v npm >/dev/null 2>&1; then
  echo "Node.js/npm not found in Python runtime; installing Node.js v${NODE_VER}..."
  NODE_DIR="/tmp/node-v${NODE_VER}-linux-x64"
  if [ ! -x "${NODE_DIR}/bin/npm" ]; then
    curl -fsSL "https://nodejs.org/dist/v${NODE_VER}/node-v${NODE_VER}-linux-x64.tar.xz" -o /tmp/node.tar.xz
    tar -xJf /tmp/node.tar.xz -C /tmp
    rm -f /tmp/node.tar.xz
  fi
  export PATH="${NODE_DIR}/bin:${PATH}"
fi

echo "Using Python: $(python --version)"
echo "Using Node: $(node -v), npm: $(npm -v)"

pip install -r backend/requirements.txt
cd frontend
npm ci
npm run build
