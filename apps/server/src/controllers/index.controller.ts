import type { Request, Response } from 'express';
import { prisma, qdrant, env } from '../config/clients.js';
import { enqueueIndexing, removeInactiveIndexJob } from '../services/queue.service.js';
import { deleteSourceFile, uploadSourceFile } from '../services/storage.service.js';
import { sourceIdParamSchema, sourceRequestSchema, sourceTypeParamSchema } from '../schemas/index.js';
import { parseYoutubeCaptions } from '../modules/youtube/youtube.captions.js';

function badRequest(res: Response, error: unknown): void {
  res.status(400).json({ error: error instanceof Error ? error.message : 'Invalid request.' });
}

// Queue indexing and mark the source failed if enqueueing fails.
async function queueSource(sourceId: string): Promise<string> {
  try { return await enqueueIndexing(sourceId); }
  catch (error) {
    await prisma.source.update({ where: { id: sourceId }, data: { status: 'FAILED', error: 'Could not enqueue indexing job.' } });
    throw error;
  }
}

// Ensure the source belongs to an existing notebook.
async function requireNotebook(notebookId: string): Promise<void> {
  const notebook = await prisma.notebook.findUnique({ where: { id: notebookId }, select: { id: true } });
  if (!notebook) throw new Error('Notebook not found. Create one with POST /notebooks first.');
}

// Validate the request, save the source, and queue background indexing.
export async function createSource(req: Request, res: Response): Promise<void> {
  const kind = sourceTypeParamSchema.safeParse(req.params);
  if (!kind.success) { badRequest(res, kind.error); return; }
  const sourceType = kind.data.sourceType;
  let fileInfo: { id: string; url: string } | undefined;
  let createdSourceId: string | undefined;

  try {
    let body = req.body;
    if (typeof body === 'string') body = JSON.parse(body);
    const parsed = sourceRequestSchema.safeParse(body);
    if (!parsed.success) { badRequest(res, parsed.error); return; }
    const input = parsed.data;
    await requireNotebook(input.notebookId);

    let type: 'PDF' | 'TXT' | 'YOUTUBE' | 'WEB' | 'RAW_TEXT';
    let title = input.title ?? '';
    const file = req.file as Express.Multer.File | undefined;
    if (sourceType === 'pdf' || sourceType === 'txt') {
      if (!file) { res.status(400).json({ error: 'Attach one file using multipart field "file".' }); return; }
      const ext = file.originalname.toLowerCase().split('.').pop();
      if (ext !== sourceType || (sourceType === 'pdf' && file.mimetype !== 'application/pdf') ||
          (sourceType === 'txt' && !['text/plain', 'application/octet-stream'].includes(file.mimetype))) {
        res.status(415).json({ error: `File must be a valid .${sourceType} file.` }); return;
      }
      if (sourceType === 'pdf' && file.buffer.subarray(0, 5).toString('ascii') !== '%PDF-') {
        res.status(415).json({ error: 'Uploaded file does not have a valid PDF signature.' }); return;
      }
      if (sourceType === 'txt' && file.buffer.subarray(0, 4).includes(0)) {
        res.status(415).json({ error: 'TXT files must contain UTF-8 text, not binary data.' }); return;
      }
      fileInfo = await uploadSourceFile(file.buffer, file.originalname);
      type = sourceType === 'pdf' ? 'PDF' : 'TXT';
      title ||= file.originalname;
    } else if (sourceType === 'youtube' || sourceType === 'web') {
      if (!input.url) { res.status(400).json({ error: 'A url is required.' }); return; }
      const url = new URL(input.url);
      if (sourceType === 'youtube' && !['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtu.be', 'www.youtu.be'].includes(url.hostname.toLowerCase())) {
        res.status(400).json({ error: 'url must be a YouTube video URL.' }); return;
      }
      type = sourceType === 'youtube' ? 'YOUTUBE' : 'WEB';
      title ||= url.hostname;
      if (type === 'YOUTUBE' && input.vtt) parseYoutubeCaptions(input.vtt);
    } else {
      if (!input.text) { res.status(400).json({ error: 'A text value is required.' }); return; }
      type = 'RAW_TEXT';
      title ||= input.text.slice(0, 80);
    }

    // Save the source before queueing so the worker can load it by ID.
    const source = await prisma.source.create({
      data: {
        notebookId: input.notebookId,
        type,
        title,
        originalName: file?.originalname,
        url: input.url,
        textContent: type === 'RAW_TEXT' ? input.text : type === 'YOUTUBE' ? input.vtt : undefined,
        storageId: fileInfo?.id,
        storageUrl: fileInfo?.url,
      },
    });
    createdSourceId = source.id;
    // Return immediately while the worker processes the source.
    const jobId = await queueSource(source.id);
    res.status(202).json({ sourceId: source.id, status: source.status, jobId });
  } catch (error) {
    if (fileInfo && !createdSourceId) await deleteSourceFile(fileInfo.id).catch(() => undefined);
    res.status(createdSourceId ? 503 : 400).json({
      error: error instanceof Error ? error.message : 'Unable to accept source.',
      ...(createdSourceId ? { sourceId: createdSourceId, status: 'FAILED' } : {}),
    });
  }
}

// Return the current indexing status and source details.
export async function getSourceStatus(req: Request, res: Response): Promise<void> {
  const params = sourceIdParamSchema.safeParse(req.params);
  if (!params.success) { badRequest(res, params.error); return; }
  const source = await prisma.source.findUnique({ where: { id: params.data.sourceId }, select: {
    id: true, notebookId: true, type: true, status: true, title: true, originalName: true,
    url: true, error: true, chunkCount: true, createdAt: true, updatedAt: true,
  } });
  if (!source) { res.status(404).json({ error: 'Source not found.' }); return; }
  res.json(source);
}

// Queue an existing source for indexing again.
export async function reindexSource(req: Request, res: Response): Promise<void> {
  const params = sourceIdParamSchema.safeParse(req.params);
  if (!params.success) { badRequest(res, params.error); return; }
  const sourceId = params.data.sourceId;
  const source = await prisma.source.findUnique({ where: { id: sourceId }, select: { id: true } });
  if (!source) { res.status(404).json({ error: 'Source not found.' }); return; }

  let markedPending = false;
  try {
    await removeInactiveIndexJob(sourceId);
    await prisma.source.update({ where: { id: sourceId }, data: { status: 'PENDING', error: null, chunkCount: 0 } });
    markedPending = true;
    const jobId = await enqueueIndexing(sourceId);
    res.status(202).json({ sourceId, status: 'PENDING', jobId });
  } catch (error) {
    if (markedPending) {
      await prisma.source.update({ where: { id: sourceId }, data: { status: 'FAILED', error: 'Could not enqueue indexing job.' } });
    }
    const message = error instanceof Error ? error.message : 'Unable to reindex source.';
    res.status(message.includes('already being indexed') ? 409 : 503).json({ error: message });
  }
}

// Remove the source and its stored vectors and uploaded file.
export async function deleteSource(req: Request, res: Response): Promise<void> {
  const params = sourceIdParamSchema.safeParse(req.params);
  if (!params.success) { badRequest(res, params.error); return; }
  const source = await prisma.source.findUnique({ where: { id: params.data.sourceId } });
  if (!source) { res.status(404).json({ error: 'Source not found.' }); return; }
  try {
    await removeInactiveIndexJob(source.id);
    const collection = await qdrant.collectionExists(env.QDRANT_COLLECTION);
    if (collection.exists) {
      await qdrant.delete(env.QDRANT_COLLECTION, { wait: true, filter: { must: [{ key: 'sourceId', match: { value: source.id } }] } });
    }
    if (source.storageId) await deleteSourceFile(source.storageId);
    await prisma.source.delete({ where: { id: source.id } });
    res.status(204).end();
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Could not delete source.';
    res.status(message.includes('already being indexed') ? 409 : 502).json({ error: message });
  }
}
