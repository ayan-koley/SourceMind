FROM node:22-bookworm-slim

RUN apt-get update \
    && apt-get install -y --no-install-recommends ffmpeg python3 python3-venv ca-certificates libgomp1 \
    && python3 -m venv /opt/yt-dlp \
    && /opt/yt-dlp/bin/pip install --no-cache-dir yt-dlp \
    && rm -rf /var/lib/apt/lists/*

ENV PATH="/opt/yt-dlp/bin:$PATH"
WORKDIR /app

COPY package.json package-lock.json ./
COPY apps/server/package.json ./apps/server/package.json
COPY apps/client/package.json ./apps/client/package.json
RUN npm ci --workspace=apps/server --include-workspace-root

COPY apps/server/src ./apps/server/src
COPY apps/server/types ./apps/server/types
COPY apps/server/prisma ./apps/server/prisma
COPY apps/server/prisma7.config.ts apps/server/tsconfig.json ./apps/server/

WORKDIR /app/apps/server
RUN DATABASE_URL=postgresql://build:build@localhost:5432/build npm run prisma:generate -- --config prisma7.config.ts \
    && npm run build

ENV NODE_ENV=production
EXPOSE 4000
CMD ["npm", "start"]
