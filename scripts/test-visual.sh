#!/bin/sh
set -eu

# Use the same browsers and fonts as CI, even on macOS. Install dependencies
# inside the container so the host's node_modules stays untouched.
image=$(awk '$1 == "image:" && $2 ~ /playwright/ { print $2; exit }' .github/workflows/ci.yml)
if [ -z "$image" ]; then
  echo "Cannot find the Playwright image in the CI workflow." >&2
  exit 1
fi

mkdir -p playwright-report tests/layout/snapshots
docker run --rm --shm-size=1g -w /tmp \
  --user "$(id -u):$(id -g)" -e HOME=/tmp/home \
  -e PLAYWRIGHT_SKIP_BUILD=1 -e PLAYWRIGHT_VISUAL=1 \
  -v "$PWD/package.json:/tmp/package.json:ro" \
  -v "$PWD/package-lock.json:/tmp/package-lock.json:ro" \
  -v "$PWD/playwright.config.ts:/tmp/playwright.config.ts:ro" \
  -v "$PWD/.output/public:/tmp/.output/public:ro" \
  -v "$PWD/tests:/tmp/tests:ro" \
  -v "$PWD/tests/layout/snapshots:/tmp/tests/layout/snapshots" \
  -v "$PWD/playwright-report:/tmp/playwright-report" \
  "$image" sh -ec '
    mkdir -p "$HOME"
    npm ci --ignore-scripts --no-audit --no-fund
    npm run test:e2e -- --project=layout "$@"
  ' sh "$@"
