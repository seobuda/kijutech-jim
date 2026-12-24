# El ente en un contenedor. Las claves llegan como variables al arrancar, nunca dentro de la imagen.
FROM node:24-alpine AS web
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --ignore-scripts --no-audit --no-fund
COPY . .
RUN npx vite build

FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production PORT=3000
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts --no-audit --no-fund && npm cache clean --force
COPY server ./server
COPY shared ./shared
COPY scripts/uso.mjs scripts/clave.mjs ./scripts/
COPY --from=web /app/dist ./dist
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=60s CMD wget -qO /dev/null http://127.0.0.1:3000/api/health || exit 1
CMD ["node", "server/index.js"]
