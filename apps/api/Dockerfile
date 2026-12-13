# context: root repo. build: docker build -f apps/api/Dockerfile .
FROM oven/bun:1.4.5 AS deps
WORKDIR /app
COPY package.json bun.lock ./
COPY apps/web/package.json apps/web/
COPY apps/api/package.json apps/api/
RUN bun install --frozen-lockfile --production --filter georeach-api && mkdir -p apps/api/node_modules

FROM oven/bun:1.4.5
LABEL org.opencontainers.image.title="georeach-backend" \
      org.opencontainers.image.source="https://github.com/kkafi09/georeach"
WORKDIR /app
ENV NODE_ENV=production DATA_MODE=replay PORT=3000 HOST=0.0.0.0
COPY --from=deps /app/node_modules node_modules
COPY --from=deps /app/apps/api/node_modules apps/api/node_modules
COPY package.json ./
COPY apps/api/package.json apps/api/tsconfig.json apps/api/
COPY apps/api/src apps/api/src
COPY apps/api/data apps/api/data
# fixture sintetis dipakai sebagai cadangan replay dan mode mock
COPY apps/web/src/lib/api/types.ts apps/web/src/lib/api/
COPY apps/web/src/lib/api/mock/index.ts apps/web/src/lib/api/mock/
# berkas repo bisa bermode 600; kode tetap milik root dan hanya bisa dibaca bun
# token live disimpan di volume, bukan di image
RUN chmod -R a+rX,go-w /app && mkdir -p /data && chown bun:bun /data && chmod 700 /data
USER bun
WORKDIR /app/apps/api
EXPOSE 3000
HEALTHCHECK --interval=15s --timeout=3s --start-period=5s --retries=3 \
  CMD bun -e "fetch('http://127.0.0.1:'+(process.env.PORT||3000)+'/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["bun", "src/index.ts"]
