# Prepared for Nassande1/bitacorner main at 8fa2e2d; not deployed.
FROM node:24-bookworm-slim AS build
WORKDIR /app
COPY package*.json ./
# The repository lockfile does not match package.json; resolve dependencies at build time.
RUN npm install --no-audit --no-fund
COPY . .
RUN npm run build && npm prune --omit=dev

FROM node:24-bookworm-slim AS runtime
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build --chown=node:node /app/ /app/
USER node
CMD ["node", "--import", "tsx", "server.ts"]
