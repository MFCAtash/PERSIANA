# Visual regression must run on ONE pinned OS/browser/font stack. Keep the tag equal to the @playwright/test version.
ARG PLAYWRIGHT_TAG=v1.56.0-noble
FROM mcr.microsoft.com/playwright:${PLAYWRIGHT_TAG}
RUN apt-get update && apt-get install -y --no-install-recommends python3 python3-pip && rm -rf /var/lib/apt/lists/*
WORKDIR /work
ENV CI=1 VISUAL=1
CMD ["bash", "-lc", "pip3 install --break-system-packages -r requirements.txt && npm ci && npm run build && npm run test:e2e -w @persiana/web"]
