FROM node:26.15.1-bookworm-slim

RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates libgomp1 \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY package.json package-lock.json ./
COPY apps/server/package.json ./apps/server/package.json
RUN npm ci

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
