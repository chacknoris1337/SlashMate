# Container deploy (Render Docker runtime and similar): the bundle is built
# into dist/ at image build time; the Node host serves only from dist/ and
# honours $PORT (default 8787).
FROM node:22-slim

WORKDIR /app

# Dependency layer first so it stays cached while the source changes.
# npm ci must run before NODE_ENV=production so devDependencies (esbuild,
# used by scripts/build-standalone.js) are installed.
COPY package.json package-lock.json ./
RUN npm ci

COPY . .
# Creates dist/ (game bundle + phaser.min.js + standalone SlashMate.html).
RUN npm run build

# Match render.yaml: production behaviour. Attach DATABASE_URL (the Render
# Postgres connection string) as a service env var for cloud accounts; without
# it the game and /health still work and account APIs answer "unavailable".
ENV NODE_ENV=production

EXPOSE 8787
CMD ["node", "server/node.js"]
