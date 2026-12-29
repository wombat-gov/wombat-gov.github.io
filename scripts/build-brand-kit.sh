#!/usr/bin/env bash
# Build downloads/wombat-brand-kit.zip from the generated brand assets.
# Run from the repository root:  sh scripts/build-brand-kit.sh
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
STAGE="$(mktemp -d)"
trap 'rm -rf "$STAGE"' EXIT

mkdir -p "$STAGE/wombat-brand-kit/mascot" "$STAGE/wombat-brand-kit/full" "$STAGE/wombat-brand-kit/pillars" "$STAGE/wombat-brand-kit/og"

cp "$ROOT"/astro/public/images/brand/mascot/*.svg "$STAGE/wombat-brand-kit/mascot/"
cp "$ROOT"/astro/public/images/brand/mascot/full/*.png "$STAGE/wombat-brand-kit/full/"
cp "$ROOT"/astro/public/images/brand/pillars/*.svg "$STAGE/wombat-brand-kit/pillars/"
cp "$ROOT"/astro/public/images/og/brand.png \
   "$ROOT"/astro/public/images/og/wombat-room.png \
   "$ROOT"/astro/public/images/og/pillars/security.png \
   "$ROOT"/astro/public/images/og/pillars/sovereign.png \
   "$ROOT"/astro/public/images/og/pillars/agentic.png \
   "$STAGE/wombat-brand-kit/og/"
cp "$ROOT/scripts/brand-kit-README.txt" "$STAGE/wombat-brand-kit/README.txt"

mkdir -p "$ROOT/downloads"
rm -f "$ROOT/downloads/wombat-brand-kit.zip"
(cd "$STAGE" && zip -rq "$ROOT/downloads/wombat-brand-kit.zip" wombat-brand-kit)
echo "wrote downloads/wombat-brand-kit.zip"
