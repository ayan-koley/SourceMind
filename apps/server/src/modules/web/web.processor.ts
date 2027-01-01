import { env } from '../../config/clients.js';
import { storeChunkDocuments } from '../../services/chunk-storage.service.js';
import { chunkTextWithDocling } from '../pdf/docling/docling.client.js';
import { parseWeb } from './web.parser.js';

export async function indexWeb(
  source: { id: string; notebookId: string; title: string; url: string | null },
): Promise<{ title: string; chunkCount: number }> {
  if (!source.url) throw new Error('Web source has no URL.');
  const parsed = await parseWeb(source.url);
  const chunks = await chunkTextWithDocling(parsed.text, source.id + '.md', {
    baseUrl: env.DOCLING_BASE_URL,
    apiKey: env.DOCLING_API_KEY,
    timeoutMs: env.DOCLING_TIMEOUT_MS,
  });
  const chunkCount = await storeChunkDocuments(
    { ...source },
    chunks.map((chunk) => ({
      pageContent: chunk.text,
      metadata: {
        sourceId: source.id,
        notebookId: source.notebookId,
        sourceType: 'web',
        pageTitle: parsed.title,
        url: source.url,
        title: chunk.headings.at(-1) || parsed.title,
        headings: chunk.headings,
        captions: chunk.captions,
        docling: {
          chunkIndex: chunk.chunkIndex,
          pageNumbers: chunk.pageNumbers,
          docItems: chunk.docItems,
          tokenCount: chunk.tokenCount,
        },
      },
    })),
  );
  return { title: parsed.title, chunkCount };
}
