#!/usr/bin/env sh
# Runs the full E2E + visual suite in the pinned Playwright image.
#   sh scripts/e2e-docker.sh                 compare against baselines
#   sh scripts/e2e-docker.sh --update        (re)create baselines — review the diff in git before committing!
set -e
TAG="${PLAYWRIGHT_TAG:-v1.56.0-noble}"
docker build -f docker/playwright.Dockerfile --build-arg PLAYWRIGHT_TAG="$TAG" -t persiana-e2e .
if [ "$1" = "--update" ]; then
  docker run --rm --ipc=host -v "$PWD":/work -w /work persiana-e2e bash -lc "pip3 install --break-system-packages -r requirements.txt && npm ci && npm run build && npm run test:e2e -w @persiana/web -- --update-snapshots"
else
  docker run --rm --ipc=host -v "$PWD":/work -w /work persiana-e2e
fi
