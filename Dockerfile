FROM node:22-bookworm-slim AS build
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates protobuf-compiler && rm -rf /var/lib/apt/lists/* \
    && corepack enable && corepack prepare pnpm@9.15.0 --activate
COPY . .
RUN pnpm install --frozen-lockfile
RUN pnpm build

FROM build AS runtime
ENV NODE_ENV=production
RUN mkdir -p /data && chown -R node:node /data /app
USER node
CMD ["pnpm", "--filter", "@relayhaven/api", "start"]
