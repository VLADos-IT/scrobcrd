FROM docker.io/node:24-alpine

WORKDIR /app

COPY package*.json ./

RUN npm ci --omit=dev

COPY api ./api
COPY lib ./lib
COPY docs ./docs
COPY server.js ./

ENV NODE_ENV=production
USER node
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO- http://127.0.0.1:3000/healthz || exit 1

CMD ["node", "server.js"]
