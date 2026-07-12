# Single image used for both the web process and the background worker
# (see docker-compose.yml) — the worker imports directly from src/, so it
# needs the full source tree and node_modules rather than a trimmed
# "standalone" Next.js build.
FROM node:20-bookworm-slim

WORKDIR /app

COPY package.json package-lock.json* ./
RUN npm install

COPY . .

RUN npm run build
RUN npm prune --omit=dev

ENV NODE_ENV=production
EXPOSE 3000

CMD ["npm", "start"]
