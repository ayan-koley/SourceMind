import 'dotenv/config';
import { z } from 'zod';

// IMPLEMENTATION STEPS (see /IMPLEMENTATION_PLAN.md, Phase 1):
// 1. Keep this schema as the single source of truth for environment variables.
// 2. Tighten required provider credentials when their features are enabled;
//    allow local development to omit optional integrations.
// 3. Validate URL formats and export the parsed config once at startup.

const envSchema = z.object({
  PORT: z.coerce.number().default(4000),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  DATABASE_URL: z.string().min(1),
  REDIS_URL: z.string().default('redis://localhost:6379'),
  QDRANT_URL: z.string().default('http://localhost:6333'),
  QDRANT_API_KEY: z.string().optional().default(''),
  QDRANT_COLLECTION: z.string().default('sourcemind_chunks'),
  EMBEDDING_MODEL: z.string().default('Xenova/all-MiniLM-L6-v2'),
  MAX_UPLOAD_MB: z.coerce.number().int().positive().max(100).default(25),
  CLOUDINARY_CLOUD_NAME: z.string().optional().default(''),
  CLOUDINARY_API_KEY: z.string().optional().default(''),
  CLOUDINARY_API_SECRET: z.string().optional().default(''),
  GROQ_API_KEY: z.string().optional().default(''),
  GROQ_CHAT_MODEL: z.string().default('openai/gpt-oss-20b'),
  OLLAMA_BASE_URL: z.string().url().default('http://localhost:11434'),
  OLLAMA_MODEL: z.string().min(1).default('qwen2.5:3b-instruct'),
  DOCLING_BASE_URL: z.string().url().default('http://localhost:5001'),
  DOCLING_API_KEY: z.string().optional().default(''),
  DOCLING_TIMEOUT_MS: z.coerce.number().int().positive().default(600_000),
  CRAWL4AI_URL: z.string().url().default('https://api.crawl4ai.com'),
  CRAWL4AI_API_KEY: z.string().optional().default(''),
  FFMPEG_PATH: z.string().default('ffmpeg'),
  YTDLP_PATH: z.string().default('yt-dlp'),
});

export type Env = z.infer<typeof envSchema>;

export function loadEnv(): Env {
  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    console.error('Invalid environment variables:', parsed.error.flatten().fieldErrors);
    process.exit(1);
  }
  return parsed.data;
}
