# build context คือโฟลเดอร์ Backend
FROM node:24-bookworm-slim AS base
WORKDIR /app
# Prisma engine ต้องใช้ OpenSSL
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates \
    && rm -rf /var/lib/apt/lists/*

# มี Prisma CLI และ tsx (devDependencies) สำหรับ migrate และ seed
FROM base AS tools
ENV CHECKPOINT_DISABLE=1 npm_config_update_notifier=false
COPY package.json package-lock.json ./
RUN npm ci
COPY prisma ./prisma
RUN npx prisma generate
# สคริปต์สร้าง rich menu ใช้ src/richmenus.ts ร่วมกับ API
COPY src ./src
COPY scripts ./scripts
USER node

FROM tools AS build
USER root
COPY tsconfig.json ./
RUN npm run build && npm prune --omit=dev

FROM base AS runtime
ENV NODE_ENV=production
COPY --from=build /app/package.json ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
USER node
EXPOSE 4000
CMD ["node", "dist/src/index.js"]
