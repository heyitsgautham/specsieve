# syntax=docker/dockerfile:1
# Builds the web app and serves it with `next start` on port 3108, with GET /api/health as
# the container health check.
# The derived data in data/derived is committed, so the image never downloads or runs the
# embedding model. Rebuild that data with `pnpm engine build` outside Docker.

FROM node:24-bookworm-slim AS build
WORKDIR /app
# onnxruntime-node comes in through the engine's dev dependencies; skip its CUDA download
ENV ONNXRUNTIME_NODE_INSTALL_CUDA=skip \
    PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 \
    COREPACK_ENABLE_DOWNLOAD_PROMPT=0 \
    NEXT_TELEMETRY_DISABLED=1
RUN corepack enable

# Install from the lockfile alone first, so a code change reuses the dependency layer.
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY engine/package.json engine/package.json
COPY web/package.json web/package.json
RUN pnpm install --frozen-lockfile

COPY . .
# Next inlines NEXT_PUBLIC_ variables at build time, so the display names are build arguments.
ARG NEXT_PUBLIC_PRODUCT=""
ARG NEXT_PUBLIC_PS=""
ARG NEXT_PUBLIC_EVENT=""
ARG NEXT_PUBLIC_TAGLINE=""
RUN pnpm build

FROM node:24-bookworm-slim AS run
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1
COPY --from=build --chown=node:node /app /app
# Start Next directly, so the container needs neither pnpm nor network access at start.
WORKDIR /app/web
USER node
EXPOSE 3108
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3108/api/health').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"
CMD ["node_modules/.bin/next", "start", "-p", "3108"]
