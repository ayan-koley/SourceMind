import { storeChunkDocuments } from '../../services/chunk-storage.service.js';
import { agenticChunk } from '../ingestion/chunking/agentic-chunker.js';
import { prepareParagraphs } from './chunking/semantic-splitter.js';

export async function indexPdf(
  source: { id: string; notebookId: string; title: string; url: string | null },
  pages: ReadonlyArray<{ pageNumber: number; text: string }>,
): Promise<number> {
  const paragraphs = await prepareParagraphs(pages);
  const chunks = await agenticChunk(paragraphs);
  return storeChunkDocuments(source, chunks.map(chunk => {
    if (chunk.pageNumber === undefined || chunk.pageEndNumber === undefined) {
      throw new Error('PDF chunk is missing its page range.');
    }
    return {
      pageContent: chunk.content,
      metadata: {
        sourceId: source.id,
        notebookId: source.notebookId,
        sourceType: 'pdf',
        pageTitle: source.title,
        url: source.url,
        title: chunk.title,
        topics: chunk.topics,
        location: { pageNumber: chunk.pageNumber, pageEndNumber: chunk.pageEndNumber },
      },
    };
  }));
}
