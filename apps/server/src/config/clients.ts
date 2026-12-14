import { PrismaPg } from '@prisma/adapter-pg';
import { QdrantClient } from '@qdrant/js-client-rest';
import { v2 as cloudinary } from 'cloudinary';
import { Redis } from 'ioredis';
import { PrismaClient } from '../generated/prisma/client.js';
import { loadEnv } from './env.js';

export const env = loadEnv();
const adapter = new PrismaPg({ connectionString: env.DATABASE_URL });
export const prisma = new PrismaClient({ adapter });

export const redis = new Redis(env.REDIS_URL, {
  maxRetriesPerRequest: null,
  enableReadyCheck: true,
});

export const qdrant = new QdrantClient({
  url: env.QDRANT_URL,
  ...(env.QDRANT_API_KEY ? { apiKey: env.QDRANT_API_KEY } : {}),
});

cloudinary.config({
  cloud_name: env.CLOUDINARY_CLOUD_NAME,
  api_key: env.CLOUDINARY_API_KEY,
  api_secret: env.CLOUDINARY_API_SECRET,
  secure: true,
});
export { cloudinary };

export async function closeClients(): Promise<void> {
  await Promise.allSettled([prisma.$disconnect(), redis.quit()]);
}
