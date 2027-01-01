import { setTimeout as delay } from 'node:timers/promises';
import { z } from 'zod';

const taskSchema = z.object({
  task_id: z.string().min(1),
  task_status: z.string().optional(),
});

const resultSchema = z.object({
  chunks: z.array(z.object({
    text: z.string(),
    chunk_index: z.number().int().nonnegative().optional(),
    headings: z.array(z.string()).nullable().optional(),
    captions: z.array(z.string()).nullable().optional(),
    page_numbers: z.array(z.number().int().positive()).nullable().optional(),
    doc_items: z.array(z.string()).optional(),
    num_tokens: z.number().int().nonnegative().nullable().optional(),
  })),
});

export type DoclingPdfChunk = {
  text: string;
  chunkIndex: number;
  headings: string[];
  captions: string[];
  pageNumbers: number[];
  docItems: string[];
  tokenCount?: number;
};

type DoclingOptions = {
  baseUrl: string;
  apiKey?: string;
  timeoutMs: number;
};

export function parseDoclingChunks(value: unknown): DoclingPdfChunk[] {
  const result = resultSchema.parse(value);
  const chunks = result.chunks.flatMap((chunk, index) => {
    const text = chunk.text.trim();
    if (!text) return [];
    return [{
      text,
      chunkIndex: chunk.chunk_index ?? index,
      headings: chunk.headings ?? [],
      captions: chunk.captions ?? [],
      pageNumbers: [...new Set(chunk.page_numbers ?? [])].sort((a, b) => a - b),
      docItems: chunk.doc_items ?? [],
      ...(chunk.num_tokens != null ? { tokenCount: chunk.num_tokens } : {}),
    }];
  });
  if (!chunks.length) throw new Error('Docling returned no readable PDF chunks.');
  return chunks;
}

export async function chunkFileWithDocling(
  file: Uint8Array,
  filename: string,
  mimeType: string,
  options: DoclingOptions,
): Promise<DoclingPdfChunk[]> {
  const base = options.baseUrl.replace(/\/+$/, '');
  const deadline = Date.now() + options.timeoutMs;
  const headers: Record<string, string> = options.apiKey ? { 'X-Api-Key': options.apiKey } : {};
  const remaining = () => {
    const ms = deadline - Date.now();
    if (ms <= 0) throw new Error('Docling processing timed out.');
    return ms;
  };
  const request = async (path: string, init: RequestInit = {}): Promise<unknown> => {
    let response: Response;
    try {
      response = await fetch(base + path, {
        ...init,
        headers,
        signal: AbortSignal.timeout(remaining()),
      });
    } catch (error) {
      throw new Error('Could not complete the Docling request.', { cause: error });
    }
    if (!response.ok) throw new Error('Docling request failed (HTTP ' + response.status + ').');
    return response.json();
  };

  const form = new FormData();
  form.append('files', new Blob([Uint8Array.from(file)], { type: mimeType }), filename);
  form.append('convert_do_ocr', 'false');
  form.append('convert_table_mode', 'fast');
  form.append('chunking_max_tokens', '384');
  form.append('chunking_merge_peers', 'true');
  form.append('chunking_use_markdown_tables', 'true');

  const submitted = taskSchema.parse(await request('/v1/chunk/hybrid/file/async', { method: 'POST', body: form }));
  const taskId = encodeURIComponent(submitted.task_id);
  while (true) {
    const status = taskSchema.parse(await request('/v1/status/poll/' + taskId + '?wait=5'));
    if (status.task_status === 'success' || status.task_status === 'partial_success') break;
    if (status.task_status !== 'pending' && status.task_status !== 'started') {
      throw new Error('Docling task ended with status ' + (status.task_status ?? 'unknown') + '.');
    }
    await delay(Math.min(500, remaining()));
  }
  return parseDoclingChunks(await request('/v1/result/' + taskId));
}

export async function chunkPdfWithDocling(
  pdf: Uint8Array,
  filename: string,
  options: DoclingOptions,
): Promise<DoclingPdfChunk[]> {
  return chunkFileWithDocling(pdf, filename, 'application/pdf', options);
}

export async function chunkTextWithDocling(
  text: string | Uint8Array,
  filename: string,
  options: DoclingOptions,
): Promise<DoclingPdfChunk[]> {
  const bytes = typeof text === 'string' ? new TextEncoder().encode(text) : text;
  return chunkFileWithDocling(bytes, filename, 'text/plain', options);
}
