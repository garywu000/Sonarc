#!/usr/bin/env bash
# Renders the README banner and the website's social preview from banner.html with headless Chrome.
set -euo pipefail
cd "$(dirname "$0")"
chrome="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
"$chrome" --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=2 --window-size=1280,560 \
  --screenshot="$PWD/../docs/assets/banner.png" "file://$PWD/banner.html" >/dev/null 2>&1
"$chrome" --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 --window-size=1200,630 \
  --screenshot="$PWD/../docs/assets/og.png" "file://$PWD/banner.html" >/dev/null 2>&1
echo "Wrote docs/assets/banner.png and docs/assets/og.png"
