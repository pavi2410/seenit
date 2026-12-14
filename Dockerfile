FROM oven/bun:1.4.5
WORKDIR /app
COPY package.json bun.lock ./
COPY apps/api/package.json ./apps/api/
COPY apps/client/package.json ./apps/client/
COPY infra/package.json ./infra/
COPY packages/core/package.json ./packages/core/
RUN bun install --frozen-lockfile --production --filter @seenit/api
COPY packages/core ./packages/core
COPY apps/api ./apps/api
WORKDIR /app/apps/api
ENV HOST=0.0.0.0 NODE_ENV=production
USER bun
EXPOSE 3400
CMD ["bun","src/index.ts"]
