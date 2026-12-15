import type { Request, Response } from 'express';
import { chatHistoryQuerySchema, notebookIdParamSchema, queryRequestSchema } from '../schemas/index.js';
import { answerQuery, listChatHistory, QueryError, streamAnswer } from '../services/rag.service.js';

// Handle POST /query: validate the payload and return either a JSON answer or an SSE token stream.
export async function createQuery(req: Request, res: Response): Promise<void> {
  // Validate notebookId, query text, optional sourceIds filter, and stream flag.
  const parsed = queryRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid query input.', details: parsed.error.flatten() });
    return;
  }

  try {
    // Non-streaming mode awaits the full grounded answer and returns JSON.
    if (!parsed.data.stream) {
      res.json(await answerQuery(parsed.data));
      return;
    }

    // Streaming mode flushes SSE headers on the first token delta and emits token events as they arrive.
    const result = await streamAnswer(parsed.data, (text) => {
      beginEventStream(res);
      res.write(`event: token\ndata: ${JSON.stringify({ text })}\n\n`);
    });
    // Emit the final done event containing the persisted answer, citations, and message IDs.
    beginEventStream(res);
    res.write(`event: done\ndata: ${JSON.stringify(result)}\n\n`);
    res.end();
  } catch (error) {
    sendQueryError(res, error);
  }
}

// Handle GET /query/:notebookId/messages: return cursor-paginated chat history for a notebook.
export async function getChatHistory(req: Request, res: Response): Promise<void> {
  // Validate the notebookId route param and optional limit/cursor query parameters.
  const params = notebookIdParamSchema.safeParse(req.params);
  const query = chatHistoryQuerySchema.safeParse(req.query);
  if (!params.success || !query.success) {
    res.status(400).json({
      error: 'Invalid chat history request.',
      details: { params: params.success ? undefined : params.error.flatten(), query: query.success ? undefined : query.error.flatten() },
    });
    return;
  }

  try {
    res.json(await listChatHistory(params.data.notebookId, query.data.limit, query.data.cursor));
  } catch (error) {
    sendQueryError(res, error);
  }
}

// Initialize Server-Sent Events (SSE) response headers once before writing stream frames.
function beginEventStream(res: Response): void {
  if (res.headersSent) return;
  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();
}

// Send errors as JSON before headers are flushed, or as an SSE error event if streaming has already started.
function sendQueryError(res: Response, error: unknown): void {
  const status = error instanceof QueryError ? error.status : 500;
  const message = error instanceof QueryError ? error.message : 'Internal server error.';
  if (!(error instanceof QueryError)) console.error('Query failed:', error);
  if (res.headersSent) {
    res.write(`event: error\ndata: ${JSON.stringify({ error: message })}\n\n`);
    res.end();
    return;
  }
  res.status(status).json({ error: message });
}
