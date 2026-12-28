import { Worker, type Job } from 'bullmq';
import { RecursiveCharacterTextSplitter } from '@langchain/textsplitters';
import { prisma, redis } from '../config/clients.js';
import { formatTime, storeChunkDocuments } from '../services/chunk-storage.service.js';
import { indexYoutube } from '../controllers/indexing/youtube.indexing.js';
import { INDEX_QUEUE_NAME, type IndexJob } from '../services/queue.service.js';
import { parseSource } from './parsers.js';
// Split source text on paragraph, line, sentence, word, then character boundaries.
const splitter = new RecursiveCharacterTextSplitter({
  chunkSize: 1_000,
  chunkOverlap: 200,
  separators: ['\n\n', '\n', '. ', ' ', ''],
});
const YOUTUBE_MARKER = /\uE000(\d+):(\d+)\uE001/g;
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
    let title = source.title;
    let chunkCount: number;
    if (source.type === 'YOUTUBE') {
      chunkCount = await indexYoutube(source);
    } else {
      const parsed = await parseSource(source);
      title = parsed.title;
      const documents = await createChunkDocuments(parsed, source);
      chunkCount = await storeChunkDocuments(source, documents);
    }
    await prisma.source.update({ where: { id: sourceId }, data: { status: 'READY', title, chunkCount } });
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
