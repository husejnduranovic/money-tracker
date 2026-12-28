# The API on a server. Railway builds it from the root of the repo (docs/hosting.md).
# To try it here: docker build -f apps/api/Dockerfile -t money-tracker-api .
FROM node:24-slim
# Prisma needs openssl to update the tables
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /app

COPY package.json package-lock.json .npmrc ./
COPY scripts ./scripts
COPY packages/shared/package.json ./packages/shared/
COPY apps/api/package.json ./apps/api/
RUN npm ci --workspace packages/shared --workspace apps/api --include-workspace-root

COPY tsconfig.base.json ./
COPY packages/shared ./packages/shared
COPY apps/api ./apps/api
# Invented expenses are only for the demo in the browser. The API online doesn't even have them.
RUN rm -rf packages/shared/src/mock
RUN npm run codegen && npm run build --workspace apps/api
# Downloads the program that updates the tables now, not at every start
RUN npx prisma version
RUN npm prune --omit=dev

# "::" is every address inside the private network, by IPv6 and IPv4. The API gets no public address.
ENV NODE_ENV=production API_HOST=:: API_PORT=4000 PORT=4000
USER node
EXPOSE 4000
# Before every new version Railway runs "npm run db:deploy" (docs/hosting.md)
CMD ["node", "apps/api/dist/main.js"]
