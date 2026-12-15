// Import only Express's request and response types; these imports disappear from the emitted JavaScript.
import type { Request, Response } from 'express';
// Get the database, vector database, and validated settings used by these handlers.
import { prisma, qdrant, env } from '../config/clients.js';
// Import the function that creates an asynchronous indexing job.
import { enqueueIndexing, removeInactiveIndexJob } from '../services/queue.service.js';
// Import helpers for saving uploaded files and removing them during cleanup.
import { deleteSourceFile, uploadSourceFile } from '../services/storage.service.js';
// Import runtime validators for request bodies and route parameters.
import { sourceIdParamSchema, sourceRequestSchema, sourceTypeParamSchema } from '../schemas/index.js';

// Send a consistent HTTP 400 response for invalid client input.
function badRequest(res: Response, error: unknown): void {
  // Include the validation message when available; otherwise use a generic message.
  res.status(400).json({ error: error instanceof Error ? error.message : 'Invalid request.' });
}

// Add a source's indexing job to the Redis-backed queue and return its job ID.
async function queueSource(sourceId: string): Promise<string> {
  // Try to enqueue the work so the HTTP request can return without waiting for indexing.
  try { return await enqueueIndexing(sourceId); }
  // Record an enqueue failure in PostgreSQL before passing the error to the caller.
  catch (error) {
    // Mark this source failed because no worker job could be created for it.
    await prisma.source.update({ where: { id: sourceId }, data: { status: 'FAILED', error: 'Could not enqueue indexing job.' } });
    // Re-throw so the route handler can send an error response to the client.
    throw error;
  }
}

// Confirm that the requested parent notebook exists before attaching a source to it.
async function requireNotebook(notebookId: string): Promise<void> {
  // Query only the notebook ID because no other notebook fields are needed here.
  const notebook = await prisma.notebook.findUnique({ where: { id: notebookId }, select: { id: true } });
  // Stop ingestion with a clear message if the client supplied an unknown notebook ID.
  if (!notebook) throw new Error('Notebook not found. Create one with POST /notebooks first.');
}

// Validate a new source request, store its input and metadata, then enqueue background indexing.
export async function createSource(req: Request, res: Response): Promise<void> {
  // Validate the URL segment against the supported source types.
  const kind = sourceTypeParamSchema.safeParse(req.params);
  // Return immediately if the path contains an unsupported source type.
  if (!kind.success) { badRequest(res, kind.error); return; }
  // Keep the validated source type for the type-specific handling below.
  const sourceType = kind.data.sourceType;
  // Hold the uploaded file's Cloudinary identifiers so they can be saved or cleaned up.
  let fileInfo: { id: string; url: string } | undefined;
  // Track whether the database source row exists so cleanup does not remove a referenced file.
  let createdSourceId: string | undefined;

  // Convert validation, storage, database, and queue errors into API responses.
  try {
    // Start with the parsed request body supplied by Express or Multer.
    let body = req.body;
    // Parse JSON text when a client sent JSON as a string rather than an object.
    if (typeof body === 'string') body = JSON.parse(body);
    // Validate and normalize the common ingestion fields.
    const parsed = sourceRequestSchema.safeParse(body);
    // Reject malformed notebook IDs, URLs, titles, or raw text before doing external work.
    if (!parsed.success) { badRequest(res, parsed.error); return; }
    // Use the validated values for source creation.
    const input = parsed.data;
    // Ensure the source will refer to a real notebook.
    await requireNotebook(input.notebookId);

    // Declare the database enum value that corresponds to the route's source type.
    let type: 'PDF' | 'TXT' | 'YOUTUBE' | 'WEB' | 'RAW_TEXT';
    // Use a supplied title, or an empty value so a source-specific default can be chosen.
    let title = input.title ?? '';
    // Multer attaches the uploaded file here for multipart requests.
    const file = req.file as Express.Multer.File | undefined;
    // Handle document uploads, which must include one file in multipart field `file`.
    if (sourceType === 'pdf' || sourceType === 'txt') {
      // Reject upload requests that did not contain a file.
      if (!file) { res.status(400).json({ error: 'Attach one file using multipart field "file".' }); return; }
      // Read the filename extension to compare it with the requested route type.
      const ext = file.originalname.toLowerCase().split('.').pop();
      // Check the extension and MIME type so obvious type mismatches are rejected.
      if (ext !== sourceType || (sourceType === 'pdf' && file.mimetype !== 'application/pdf') ||
          (sourceType === 'txt' && !['text/plain', 'application/octet-stream'].includes(file.mimetype))) {
        // Respond with HTTP 415 when the uploaded file is not the requested format.
        res.status(415).json({ error: `File must be a valid .${sourceType} file.` }); return;
      }
      // Check the PDF signature bytes instead of trusting only its extension and MIME type.
      if (sourceType === 'pdf' && file.buffer.subarray(0, 5).toString('ascii') !== '%PDF-') {
        // Reject data that does not begin with the expected PDF marker.
        res.status(415).json({ error: 'Uploaded file does not have a valid PDF signature.' }); return;
      }
      // Reject likely binary files where a NUL byte appears in the initial text bytes.
      if (sourceType === 'txt' && file.buffer.subarray(0, 4).includes(0)) {
        // Explain that only text data is accepted for TXT ingestion.
        res.status(415).json({ error: 'TXT files must contain UTF-8 text, not binary data.' }); return;
      }
      // Upload the validated file and keep the provider asset ID and URL for the database row.
      fileInfo = await uploadSourceFile(file.buffer, file.originalname);
      // Convert the lowercase route value into the Prisma source enum value.
      type = sourceType === 'pdf' ? 'PDF' : 'TXT';
      // Use the original filename as the title when the client did not provide one.
      title ||= file.originalname;
    // Handle remote web pages and YouTube videos supplied as URLs.
    } else if (sourceType === 'youtube' || sourceType === 'web') {
      // A URL is required for both remote source types.
      if (!input.url) { res.status(400).json({ error: 'A url is required.' }); return; }
      // Parse the URL so its hostname can be validated and used as a default title.
      const url = new URL(input.url);
      // Ensure a YouTube request points at an accepted YouTube hostname.
      if (sourceType === 'youtube' && !['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtu.be', 'www.youtu.be'].includes(url.hostname.toLowerCase())) {
        // Return a client error instead of queuing a non-YouTube page as a video.
        res.status(400).json({ error: 'url must be a YouTube video URL.' }); return;
      }
      // Convert the route source value to the Prisma enum.
      type = sourceType === 'youtube' ? 'YOUTUBE' : 'WEB';
      // Use the site's hostname as a readable default title.
      title ||= url.hostname;
    // Handle the remaining supported route type, which is raw text.
    } else {
      // Raw text requests must include non-empty text.
      if (!input.text) { res.status(400).json({ error: 'A text value is required.' }); return; }
      // Use the raw-text enum value when saving the source.
      type = 'RAW_TEXT';
      // Derive a short title from the start of the text if no title was supplied.
      title ||= input.text.slice(0, 80);
    }

    // Create the source record before queueing so the worker can load it by ID.
    const source = await prisma.source.create({
      // Store the normalized type, notebook relation, original input, and any file storage metadata.
      data: {
        // Associate this source with the notebook requested by the caller.
        notebookId: input.notebookId,
        // Save the source enum used by the parser to choose an extraction method.
        type,
        // Save the explicit or inferred title for display and citations.
        title,
        // Keep the upload's original filename for file sources.
        originalName: file?.originalname,
        // Keep the source URL for web pages and video transcripts.
        url: input.url,
        // Persist raw text directly; other types are extracted by the worker.
        textContent: type === 'RAW_TEXT' ? input.text : undefined,
        // Save the Cloudinary asset ID for future deletion.
        storageId: fileInfo?.id,
        // Save the Cloudinary URL so the worker can download the uploaded file.
        storageUrl: fileInfo?.url,
      },
    });
    // Remember that the source row exists before handling any later failure.
    createdSourceId = source.id;
    // Queue the asynchronous parse, chunk, embed, and vector-upsert work.
    const jobId = await queueSource(source.id);
    // Return HTTP 202 because indexing continues asynchronously after this response.
    res.status(202).json({ sourceId: source.id, status: source.status, jobId });
  // Handle any request, provider, database, or queue error raised above.
  } catch (error) {
    // Remove an uploaded file only when no database row was created to reference it.
    if (fileInfo && !createdSourceId) await deleteSourceFile(fileInfo.id).catch(() => undefined);
    // Use 503 if the source row exists but queueing failed; otherwise report invalid/unavailable input.
    res.status(createdSourceId ? 503 : 400).json({
      // Send a readable error when available, or a fallback message for unknown thrown values.
      error: error instanceof Error ? error.message : 'Unable to accept source.',
      // Include the source ID and failed status when a row was already created.
      ...(createdSourceId ? { sourceId: createdSourceId, status: 'FAILED' } : {}),
    });
  }
}

// Return the persisted processing status and display metadata for one source.
export async function getSourceStatus(req: Request, res: Response): Promise<void> {
  // Validate the source ID from the URL path before querying the database.
  const params = sourceIdParamSchema.safeParse(req.params);
  // Reject malformed IDs without making a database call.
  if (!params.success) { badRequest(res, params.error); return; }
  // Fetch only fields the client needs to monitor and display the source.
  const source = await prisma.source.findUnique({ where: { id: params.data.sourceId }, select: {
    // Include the source and notebook identifiers, status, and basic source details.
    id: true, notebookId: true, type: true, status: true, title: true, originalName: true,
    // Include the source URL, latest processing error, and number of indexed chunks.
    url: true, error: true, chunkCount: true, createdAt: true, updatedAt: true,
  } });
  // Respond with 404 when no source exists with the supplied ID.
  if (!source) { res.status(404).json({ error: 'Source not found.' }); return; }
  // Serialize the selected source fields as JSON with the default HTTP 200 status.
  res.json(source);
}

// Remove a source from the vector index, file storage, and PostgreSQL.
// Requeue an existing source so it receives current extraction and location metadata.
export async function reindexSource(req: Request, res: Response): Promise<void> {
  const params = sourceIdParamSchema.safeParse(req.params);
  if (!params.success) { badRequest(res, params.error); return; }
  const sourceId = params.data.sourceId;
  const source = await prisma.source.findUnique({ where: { id: sourceId }, select: { id: true } });
  if (!source) { res.status(404).json({ error: 'Source not found.' }); return; }

  let markedPending = false;
  try {
    // Remove retained completed or failed jobs so the stable job ID can be reused.
    await removeInactiveIndexJob(sourceId);
    // Exclude the source from queries until its refreshed vectors are ready.
    await prisma.source.update({ where: { id: sourceId }, data: { status: 'PENDING', error: null } });
    markedPending = true;
    const jobId = await enqueueIndexing(sourceId);
    res.status(202).json({ sourceId, status: 'PENDING', jobId });
  } catch (error) {
    // Mark the source failed if it was reset but the replacement job could not be queued.
    if (markedPending) {
      await prisma.source.update({ where: { id: sourceId }, data: { status: 'FAILED', error: 'Could not enqueue indexing job.' } });
    }
    const message = error instanceof Error ? error.message : 'Unable to reindex source.';
    res.status(message.includes('already being indexed') ? 409 : 503).json({ error: message });
  }
}

export async function deleteSource(req: Request, res: Response): Promise<void> {
  // Validate the source ID from the request path.
  const params = sourceIdParamSchema.safeParse(req.params);
  // Return a validation error before performing deletion work.
  if (!params.success) { badRequest(res, params.error); return; }
  // Load the source to get its vector filter and optional Cloudinary asset ID.
  const source = await prisma.source.findUnique({ where: { id: params.data.sourceId } });
  // Report a missing source without attempting external cleanup.
  if (!source) { res.status(404).json({ error: 'Source not found.' }); return; }
  // Group external and database deletion steps so provider errors become an API response.
  try {
    // Check first because Qdrant cannot delete points from a collection that does not exist.
    const collection = await qdrant.collectionExists(env.QDRANT_COLLECTION);
    // Only send the vector deletion request when the collection is present.
    if (collection.exists) {
      // Delete every vector whose payload identifies this source and wait for Qdrant to finish.
      await qdrant.delete(env.QDRANT_COLLECTION, { wait: true, filter: { must: [{ key: 'sourceId', match: { value: source.id } }] } });
    }
    // Remove the corresponding Cloudinary asset when this source came from an uploaded file.
    if (source.storageId) await deleteSourceFile(source.storageId);
    // Delete the PostgreSQL row after its external assets have been removed.
    await prisma.source.delete({ where: { id: source.id } });
    // Return HTTP 204 to indicate successful deletion with no response body.
    res.status(204).end();
  // Convert a Qdrant, Cloudinary, or database deletion error into a gateway error response.
  } catch (error) {
    // Include a provider/database error when possible, or a generic deletion error otherwise.
    res.status(502).json({ error: error instanceof Error ? error.message : 'Could not delete source.' });
  }
}
