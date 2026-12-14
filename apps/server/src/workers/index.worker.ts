import { createHash } from 'node:crypto';
import { Worker, type Job } from 'bullmq';
import { HuggingFaceTransformersEmbeddings } from '@langchain/community/embeddings/huggingface_transformers';
import { RecursiveCharacterTextSplitter } from '@langchain/textsplitters';
import { prisma, qdrant, redis, env } from '../config/clients.js';
import { INDEX_QUEUE_NAME, type IndexJob } from '../services/queue.service.js';
import { parseSource } from './parsers.js';

const embeddings = new HuggingFaceTransformersEmbeddings({ model: env.EMBEDDING_MODEL, batchSize: 32 });
// Split source text on paragraph, line, sentence, word, then character boundaries.
const splitter = new RecursiveCharacterTextSplitter({
  chunkSize: 1_000,
  chunkOverlap: 200,
  separators: ['\n\n', '\n', '. ', ' ', ''],
});
let collectionReady: Promise<void> | undefined;

async function ensureCollection(): Promise<void> {
  collectionReady ??= (async () => {
    const exists = await qdrant.collectionExists(env.QDRANT_COLLECTION);
    const dimensions = (await embeddings.embedQuery('SourceMind vector dimension probe')).length;
    if (!exists.exists) {
      await qdrant.createCollection(env.QDRANT_COLLECTION, {
        vectors: { size: dimensions, distance: 'Cosine' },
      });
      await qdrant.createPayloadIndex(env.QDRANT_COLLECTION, { field_name: 'notebookId', field_schema: 'keyword' });
      await qdrant.createPayloadIndex(env.QDRANT_COLLECTION, { field_name: 'sourceId', field_schema: 'keyword' });
    }
  })();
  await collectionReady;
}

function pointId(sourceId: string, index: number): string {
  const hex = createHash('sha256').update(`${sourceId}:${index}`).digest('hex').slice(0, 32).split('');
  hex[12] = '5';
  hex[16] = ((parseInt(hex[16]!, 16) & 0x3) | 0x8).toString(16);
  const id = hex.join('');
  return `${id.slice(0, 8)}-${id.slice(8, 12)}-${id.slice(12, 16)}-${id.slice(16, 20)}-${id.slice(20)}`;
}

async function processJob(job: Job<IndexJob>): Promise<void> {
  const { sourceId } = job.data;
  const source = await prisma.source.findUnique({ where: { id: sourceId } });
  if (!source) return;
  await prisma.source.update({ where: { id: sourceId }, data: { status: 'PROCESSING', error: null } });

  try {
    const parsed = await parseSource(source);
    // Attach source-level metadata before splitting so every generated chunk inherits it.
    const documents = await splitter.createDocuments([parsed.text], [{
      sourceId: source.id,
      sourceType: source.type === 'WEB' ? 'website' : source.type.toLowerCase(),
      pageTitle: parsed.title,
      url: source.url,
      notebookId: source.notebookId,
    }]);
    if (!documents.length) throw new Error('No text chunks were produced.');
    await ensureCollection();
    await qdrant.delete(env.QDRANT_COLLECTION, {
      wait: true,
      filter: { must: [{ key: 'sourceId', match: { value: source.id } }] },
    });

    // Embed chunks in small batches to control memory and provider workload.
    for (let offset = 0; offset < documents.length; offset += 32) {
      const batch = documents.slice(offset, offset + 32);
      const vectors = await embeddings.embedDocuments(batch.map((document) => document.pageContent));
      await qdrant.upsert(env.QDRANT_COLLECTION, {
        wait: true,
        points: batch.map((document, i) => {
          const chunkIndex = offset + i;
          const metadata = { ...document.metadata, chunkIndex };
          return {
            id: pointId(source.id, chunkIndex),
            vector: vectors[i]!,
            payload: {
              // Keep notebookId and sourceId at the top level for efficient Qdrant filtering.
              notebookId: source.notebookId,
              sourceId: source.id,
              // Store chunk content and its source/citation metadata together.
              content: document.pageContent,
              metadata,
            },
          };
        }),
      });
    }
    // Mark the source ready only after every chunk has been embedded and upserted.
    await prisma.source.update({ where: { id: sourceId }, data: { status: 'READY', title: parsed.title, chunkCount: documents.length } });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown indexing error';
    const terminal = job.attemptsMade + 1 >= (job.opts.attempts ?? 1);
    await prisma.source.update({
      where: { id: sourceId },
      data: terminal ? { status: 'FAILED', error: message.slice(0, 2_000) } : { status: 'PENDING', error: message.slice(0, 2_000) },
    });
    throw error;
  }
}

export const indexWorker = new Worker<IndexJob>(INDEX_QUEUE_NAME, processJob, {
  connection: redis,
  concurrency: 2,
  limiter: { max: 10, duration: 60_000 },
});

indexWorker.on('failed', (job, error) => {
  console.error(`Indexing job ${job?.id ?? 'unknown'} failed: ${error.message}`);
});
