# The web app on a server. Railway builds it from the root of the repo (docs/hosting.md).
# To try it here: docker build -f apps/web/Dockerfile --build-arg API_URL=http://api:4000 -t money-tracker-web .
FROM node:24-slim
WORKDIR /app

COPY package.json package-lock.json .npmrc ./
COPY scripts ./scripts
COPY packages/shared/package.json ./packages/shared/
COPY apps/web/package.json ./apps/web/
RUN npm ci --workspace packages/shared --workspace apps/web --include-workspace-root

COPY tsconfig.base.json ./
COPY packages/shared ./packages/shared
COPY apps/web ./apps/web
# Where /api leads is saved into the build, so a missing address must stop it here
ARG API_URL
RUN test -n "$API_URL" || (echo "API_URL is missing" && exit 1)
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build --workspace packages/shared && npm run build --workspace apps/web
RUN npm prune --omit=dev

ENV NODE_ENV=production
USER node
EXPOSE 3000
# Listens on PORT, which Railway sets
WORKDIR /app/apps/web
CMD ["node", "/app/node_modules/next/dist/bin/next", "start"]
