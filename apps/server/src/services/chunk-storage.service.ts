import { createHash } from 'node:crypto';
import { qdrant, env } from '../config/clients.js';
import { getEmbeddings } from './embeddings.js';

export interface ChunkDocument {
  pageContent: string;
  metadata: Record<string, unknown>;
}

let collectionReady: Promise<void> | undefined;

async function ensureCollection(): Promise<void> {
  collectionReady ??= (async () => {
    const exists = await qdrant.collectionExists(env.QDRANT_COLLECTION);
    if (!exists.exists) {
      const dimensions = (await getEmbeddings().embedQuery('SourceMind vector dimension probe')).length;
      await qdrant.createCollection(env.QDRANT_COLLECTION, {
        vectors: { size: dimensions, distance: 'Cosine' },
      });
      await qdrant.createPayloadIndex(env.QDRANT_COLLECTION, { field_name: 'notebookId', field_schema: 'keyword' });
      await qdrant.createPayloadIndex(env.QDRANT_COLLECTION, { field_name: 'sourceId', field_schema: 'keyword' });
    }
  })().catch((error) => {
    collectionReady = undefined;
    throw error;
  });
  await collectionReady;
}

function pointId(sourceId: string, index: number): string {
  const hex = createHash('sha256').update(`${sourceId}:${index}`).digest('hex').slice(0, 32).split('');
  hex[12] = '5';
  hex[16] = ((parseInt(hex[16]!, 16) & 0x3) | 0x8).toString(16);
  const id = hex.join('');
  return `${id.slice(0, 8)}-${id.slice(8, 12)}-${id.slice(12, 16)}-${id.slice(16, 20)}-${id.slice(20)}`;
}

export function formatTime(totalSeconds: number): string {
  const seconds = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const pad = (n: number) => String(n).padStart(2, '0');
  return hours ? `${pad(hours)}:${pad(minutes)}:${pad(seconds % 60)}` : `${pad(minutes)}:${pad(seconds % 60)}`;
}

export async function storeChunkDocuments(
  source: { id: string; notebookId: string },
  documents: ChunkDocument[],
): Promise<number> {
  if (!documents.length) throw new Error('No text chunks were produced.');
  await ensureCollection();
  const clearSource = () => qdrant.delete(env.QDRANT_COLLECTION, {
    wait: true,
    filter: { must: [{ key: 'sourceId', match: { value: source.id } }] },
  });
  await clearSource();
  try {
    for (let offset = 0; offset < documents.length; offset += 32) {
      const batch = documents.slice(offset, offset + 32);
      const vectors = await getEmbeddings().embedDocuments(batch.map(document => document.pageContent));
      await qdrant.upsert(env.QDRANT_COLLECTION, {
        wait: true,
        points: batch.map((document, i) => ({
          id: pointId(source.id, offset + i),
          vector: vectors[i]!,
          payload: {
            notebookId: source.notebookId,
            sourceId: source.id,
            content: document.pageContent,
            metadata: { ...document.metadata, chunkIndex: offset + i },
          },
        })),
      });
    }
  } catch (error) {
    // A retry must not inherit a partially written set of vectors.
    await clearSource().catch(cleanupError => console.error('Could not remove partial source vectors:', cleanupError));
    throw error;
  }
  return documents.length;
}
