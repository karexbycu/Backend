# build context คือโฟลเดอร์ Frontend
FROM node:24-bookworm-slim AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
# public/ ยังไม่มีใน repo สร้างไว้เพื่อให้ COPY ด้านล่างทำงานได้ทั้งสองกรณี
RUN mkdir -p public
# ค่าเหล่านี้ถูกฝังใน bundle และ routes-manifest ตอน next build
ARG NEXT_PUBLIC_LIFF_ID=""
ARG API_BASE_URL=http://api:4000
ENV NEXT_PUBLIC_LIFF_ID=$NEXT_PUBLIC_LIFF_ID API_BASE_URL=$API_BASE_URL
RUN npm run build && rm -rf .next/cache

FROM node:24-bookworm-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1
COPY --from=build /app/package.json /app/next.config.ts /app/tsconfig.json ./
# คง typescript ไว้ เพราะ next start ต้องอ่าน next.config.ts
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/public ./public
COPY --from=build --chown=node:node /app/.next ./.next
USER node
EXPOSE 3000
CMD ["node", "node_modules/next/dist/bin/next", "start", "-H", "0.0.0.0", "-p", "3000"]
