#!/bin/sh
set -eu
cd "$(dirname "$0")"
if [ ! -d node_modules ]; then
  npm install
fi
echo "Opening AWS Certification Study Lab at http://127.0.0.1:4173"
echo "Keep this window open while using labs. Press Control-C to stop."
npm run dev
