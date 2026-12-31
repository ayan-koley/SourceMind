import { storeChunkDocuments } from '../../services/chunk-storage.service.js';
import { agenticChunk } from './chunking/agentic-chunker.js';
import { prepareTextParagraphs } from './chunking/semantic-splitter.js';

export async function indexText(
  source: { id: string; notebookId: string; title: string; url: string | null; type: 'TXT' | 'RAW_TEXT' },
  text: string,
): Promise<number> {
  const paragraphs = await prepareTextParagraphs(text);
  const chunks = await agenticChunk(paragraphs);
  return storeChunkDocuments(source, chunks.map(chunk => ({
    pageContent: chunk.content,
    metadata: {
      sourceId: source.id,
      notebookId: source.notebookId,
      sourceType: source.type.toLowerCase(),
      pageTitle: source.title,
      url: source.url,
      title: chunk.title,
      topics: chunk.topics,
    },
  })));
}
