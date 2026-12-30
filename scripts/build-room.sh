#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
npx --yes esbuild@0.28.2 static/js/room-entry.js --bundle --format=iife --global-name=PortfolioRoom --target=es2020 --minify --outfile=static/js/room-v1.min.js
