import { Queue } from 'bullmq';
import { redis } from '../config/clients.js';

export const INDEX_QUEUE_NAME = 'source-indexing';
export type IndexJob = { sourceId: string };

export const indexQueue = new Queue<IndexJob>(INDEX_QUEUE_NAME, {
  connection: redis,
  defaultJobOptions: {
    attempts: 3,
    backoff: { type: 'exponential', delay: 2_000 },
    removeOnComplete: { age: 86_400, count: 2_000 },
    removeOnFail: { age: 604_800, count: 5_000 },
  },
});

export async function enqueueIndexing(sourceId: string): Promise<string> {
  const job = await indexQueue.add('index-source', { sourceId }, { jobId: `source-${sourceId}` });
  return job.id ?? `source-${sourceId}`;
}

export async function removeInactiveIndexJob(sourceId: string): Promise<void> {
  const existing = await indexQueue.getJob(`source-${sourceId}`);
  if (!existing) return;
  const state = await existing.getState();
  if (state === 'active') throw new Error('This source is already being indexed.');
  await existing.remove();
}

export async function closeQueue(): Promise<void> {
  await indexQueue.close();
}
