FROM node:20-bookworm-slim

WORKDIR /app

COPY package.json package-lock.json* ./
RUN npm install

COPY . .

# next.config.mjs's rewrites() (proxying browser-side /api/* calls to the
# backend) gets resolved into the build output at `next build` time, not
# re-read from the environment at each request — so BACKEND_URL has to be
# available *here*, as a build arg, not just as a runtime `environment:` in
# docker-compose.yml (which only applies once the container is actually
# running, too late for this step).
ARG BACKEND_URL=http://backend:4000
ENV BACKEND_URL=$BACKEND_URL

RUN npm run build
RUN npm prune --omit=dev

ENV NODE_ENV=production
EXPOSE 3000

CMD ["npm", "start"]
