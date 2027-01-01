import { env } from '../../config/clients.js';
import { storeChunkDocuments } from '../../services/chunk-storage.service.js';
import { chunkTextWithDocling } from '../pdf/docling/docling.client.js';

export async function indexText(
  source: { id: string; notebookId: string; title: string; url: string | null; type: 'TXT' | 'RAW_TEXT'; originalName?: string | null },
  text: string,
): Promise<number> {
  const filename = source.type === 'TXT'
    ? (source.originalName || source.id + '.txt')
    : (source.id + '.txt');
  const chunks = await chunkTextWithDocling(text, filename, {
    baseUrl: env.DOCLING_BASE_URL,
    apiKey: env.DOCLING_API_KEY,
    timeoutMs: env.DOCLING_TIMEOUT_MS,
  });
  return storeChunkDocuments(source, chunks.map(chunk => ({
    pageContent: chunk.text,
    metadata: {
      sourceId: source.id,
      notebookId: source.notebookId,
      sourceType: source.type.toLowerCase(),
      pageTitle: source.title,
      url: source.url,
      title: chunk.headings.at(-1) || source.title,
      headings: chunk.headings,
      captions: chunk.captions,
      docling: {
        chunkIndex: chunk.chunkIndex,
        pageNumbers: chunk.pageNumbers,
        docItems: chunk.docItems,
        tokenCount: chunk.tokenCount,
      },
    },
  })));
}
