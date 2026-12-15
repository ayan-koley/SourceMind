import { createHash } from 'node:crypto';
import { Worker, type Job } from 'bullmq';
import { RecursiveCharacterTextSplitter } from '@langchain/textsplitters';
import { prisma, qdrant, redis, env } from '../config/clients.js';
import { getEmbeddings } from '../services/embeddings.js';
import { INDEX_QUEUE_NAME, type IndexJob } from '../services/queue.service.js';
import { parseSource } from './parsers.js';
// Split source text on paragraph, line, sentence, word, then character boundaries.
const splitter = new RecursiveCharacterTextSplitter({
  chunkSize: 1_000,
  chunkOverlap: 200,
  separators: ['\n\n', '\n', '. ', ' ', ''],
});
const YOUTUBE_MARKER = /\uE000(\d+):(\d+)\uE001/g;
let collectionReady: Promise<void> | undefined;

async function ensureCollection(): Promise<void> {
  collectionReady ??= (async () => {
    const exists = await qdrant.collectionExists(env.QDRANT_COLLECTION);
    const dimensions = (await getEmbeddings().embedQuery('SourceMind vector dimension probe')).length;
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

function formatTime(totalSeconds: number): string {
  const hours = Math.floor(totalSeconds / 3_600);
  const minutes = Math.floor((totalSeconds % 3_600) / 60);
  const seconds = totalSeconds % 60;
  return hours > 0
    ? `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
    : `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

function markdownSectionAt(text: string, offset: number): { section?: string; sectionAnchor?: string } {
  const headings = [...text.slice(0, offset).matchAll(/^#{1,6}\s+(.+?)\s*#*\s*$/gm)];
  const section = headings.at(-1)?.[1]?.trim();
  if (!section) return {};
  const sectionAnchor = section.toLowerCase().replace(/[^\p{L}\p{N}\s-]/gu, '').trim().replace(/\s+/g, '-');
  return { section, sectionAnchor };
}

async function createChunkDocuments(parsed: Awaited<ReturnType<typeof parseSource>>, source: NonNullable<Awaited<ReturnType<typeof prisma.source.findUnique>>>): Promise<Array<{ pageContent: string; metadata: Record<string, unknown> }>> {
  const baseMetadata = {
    sourceId: source.id,
    sourceType: source.type === 'WEB' ? 'website' : source.type.toLowerCase(),
    pageTitle: parsed.title,
    url: source.url,
    notebookId: source.notebookId,
  };

  if (parsed.youtubeSegments?.length) {
    const timedTranscript = parsed.youtubeSegments
      .map((segment) => `\uE000${segment.startMs}:${segment.endMs}\uE001 ${segment.text}`)
      .join('\n');
    const documents = await splitter.createDocuments([timedTranscript], [baseMetadata]);
    return documents.flatMap((document) => {
      const timestamps = [...document.pageContent.matchAll(YOUTUBE_MARKER)];
      const content = document.pageContent.replace(YOUTUBE_MARKER, '').trim();
      if (!content || !timestamps.length) return [];
      const startMs = Number(timestamps[0]![1]);
      const endMs = Number(timestamps.at(-1)![2]);
      const startTimeSeconds = Math.floor(startMs / 1_000);
      const endTimeSeconds = Math.ceil(endMs / 1_000);
      return [{
        pageContent: content,
        metadata: {
          ...document.metadata,
          location: {
            startTimeSeconds,
            endTimeSeconds,
            startTime: formatTime(startTimeSeconds),
            endTime: formatTime(endTimeSeconds),
          },
        },
      }];
    });
  }

  if (parsed.pdfPages?.length) {
    const documents = await Promise.all(parsed.pdfPages.map((page) =>
      splitter.createDocuments([page.text], [{ ...baseMetadata, pageNumber: page.pageNumber }]),
    ));
    return documents.flatMap((pageDocuments) => pageDocuments.map((document) => ({
      pageContent: document.pageContent,
      metadata: { ...document.metadata, location: { pageNumber: document.metadata.pageNumber } },
    })));
  }

  const documents = await splitter.createDocuments([parsed.text], [baseMetadata]);
  let searchFrom = 0;
  return documents.map((document) => {
    const offset = parsed.text.indexOf(document.pageContent, searchFrom);
    if (offset >= 0) searchFrom = offset + Math.max(1, document.pageContent.length - 200);
    const firstLine = document.pageContent.split('\n', 1)[0] ?? '';
    const sectionOffset = /^#{1,6}\s+/.test(firstLine) ? firstLine.length : 0;
    const section = source.type === 'WEB' && offset >= 0
      ? markdownSectionAt(parsed.text, offset + sectionOffset)
      : {};
    return {
      pageContent: document.pageContent,
      metadata: { ...document.metadata, ...(Object.keys(section).length ? { location: section } : {}) },
    };
  });
}

async function processJob(job: Job<IndexJob>): Promise<void> {
  const { sourceId } = job.data;
  const source = await prisma.source.findUnique({ where: { id: sourceId } });
  if (!source) return;
  await prisma.source.update({ where: { id: sourceId }, data: { status: 'PROCESSING', error: null } });

  try {
    const parsed = await parseSource(source);
    // Split parsed content while attaching source locations such as video times, PDF pages, and web headings.
    const documents = await createChunkDocuments(parsed, source);
    if (!documents.length) throw new Error('No text chunks were produced.');
    await ensureCollection();
    await qdrant.delete(env.QDRANT_COLLECTION, {
      wait: true,
      filter: { must: [{ key: 'sourceId', match: { value: source.id } }] },
    });

    // Embed chunks in small batches to control memory and provider workload.
    for (let offset = 0; offset < documents.length; offset += 32) {
      const batch = documents.slice(offset, offset + 32);
      const vectors = await getEmbeddings().embedDocuments(batch.map((document) => document.pageContent));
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
