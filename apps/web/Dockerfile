# context: raiz repo. build: docker build -f apps/web/Dockerfile .
FROM oven/bun:1.4.5 AS build
WORKDIR /app
COPY package.json bun.lock ./
COPY apps/web/package.json apps/web/
COPY apps/api/package.json apps/api/
RUN bun install --frozen-lockfile
COPY apps/web apps/web
WORKDIR /app/apps/web
ARG VITE_DATA_MODE=api
ARG VITE_API_BASE_URL=/api
ARG VITE_WMS_URL=https://vsi.esdm.go.id/data/api/public/geohazard/map-layer/wms
ENV VITE_DATA_MODE=$VITE_DATA_MODE VITE_API_BASE_URL=$VITE_API_BASE_URL VITE_WMS_URL=$VITE_WMS_URL
RUN bun run build

FROM nginx:1.29-alpine-slim
LABEL org.opencontainers.image.title="georeach-frontend" \
      org.opencontainers.image.source="https://github.com/kkafi09/georeach"
RUN apk add --no-cache curl
ENV BACKEND_HOST=georeach-backend-dev BACKEND_PORT=3000
COPY apps/web/deploy/nginx.conf.template /etc/nginx/templates/default.conf.template
COPY apps/web/deploy/security-headers.conf /etc/nginx/snippets/security-headers.conf
COPY --from=build /app/apps/web/dist /usr/share/nginx/html
HEALTHCHECK --interval=15s --timeout=3s --start-period=5s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://127.0.0.1/ || exit 1
EXPOSE 80
