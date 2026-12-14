import { z } from 'zod';

export const notebookInputSchema = z.object({ title: z.string().trim().min(1).max(120).default('Untitled notebook') });
export const sourceRequestSchema = z.object({
  notebookId: z.string().min(1).max(128),
  title: z.string().trim().min(1).max(200).optional(),
  url: z.string().url().max(2_048).optional(),
  text: z.string().trim().min(1).max(5_000_000).optional(),
});
export const sourceIdParamSchema = z.object({ sourceId: z.string().min(1).max(128) });
export const sourceTypeParamSchema = z.object({ sourceType: z.enum(['pdf', 'txt', 'youtube', 'web', 'text']) });
