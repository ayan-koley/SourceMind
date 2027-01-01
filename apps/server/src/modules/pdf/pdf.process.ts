import { env } from '../../config/clients.js';
import { storeChunkDocuments } from '../../services/chunk-storage.service.js';
import { chunkPdfWithDocling } from './docling/docling.client.js';

export async function indexPdf(
  source: { id: string; notebookId: string; title: string; url: string | null; originalName?: string | null },
  pdf: Uint8Array,
): Promise<number> {
  const chunks = await chunkPdfWithDocling(pdf, source.originalName || source.id + '.pdf', {
    baseUrl: env.DOCLING_BASE_URL,
    apiKey: env.DOCLING_API_KEY,
    timeoutMs: env.DOCLING_TIMEOUT_MS,
  });
  return storeChunkDocuments(source, chunks.map(chunk => {
    const pageNumber = chunk.pageNumbers[0];
    const pageEndNumber = chunk.pageNumbers.at(-1);
    return {
      pageContent: chunk.text,
      metadata: {
        sourceId: source.id,
        notebookId: source.notebookId,
        sourceType: 'pdf',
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
        ...(pageNumber !== undefined && pageEndNumber !== undefined
          ? { location: { pageNumber, pageEndNumber } }
          : {}),
      },
    };
  }));
}
