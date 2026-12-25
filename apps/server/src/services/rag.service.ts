import { env } from '../config/clients.js';
import type { QueryRequest } from '../schemas/index.js';
import { generateGroundedAnswer, streamGroundedAnswer } from './answer.service.js';
import { listChatHistory, loadHistory, persistExchange, requireNotebook, resolveEligibleSources } from './chat-history.service.js';
import { retrieveWithQuadrant } from './retrieval-quadrant.service.js';
import {
  INSUFFICIENT,
  QueryError,
  type ChatHistory,
  type Citation,
  type HistoryMessage,
  type QueryResult,
  type ScoredChunk,
} from './rag.types.js';
import { toCitations } from './retrieval.service.js';

// Re-export public query types, errors, and helpers so controllers and tests have one clean entrypoint.
export { listChatHistory, QueryError, type ChatHistory, type Citation, type QueryResult };

type PreparedQuery =
  | { kind: 'final'; answer: string; citations: Citation[]; insufficientEvidence: true }
  | { kind: 'ready'; history: HistoryMessage[]; chunks: ScoredChunk[] };


export async function answerQuery(input: QueryRequest): Promise<QueryResult> {
  const prepared = await prepareQuery(input);
  if (prepared.kind === 'final') {
    return persistExchange(input, prepared.answer, prepared.citations, true);
  }

  const answer = await generateGroundedAnswer(input.query, prepared.history, prepared.chunks);
  return persistExchange(input, answer, toCitations(prepared.chunks, answer), answer === INSUFFICIENT);
}


export async function streamAnswer(input: QueryRequest, onDelta: (text: string) => void): Promise<QueryResult> {
  const prepared = await prepareQuery(input);
  // Short-circuit without opening an LLM stream when no sources are ready or retrieval found nothing.
  if (prepared.kind === 'final') return persistExchange(input, prepared.answer, prepared.citations, true);
  const answer = await streamGroundedAnswer(input.query, prepared.history, prepared.chunks, onDelta);
  return persistExchange(input, answer, toCitations(prepared.chunks, answer), false);
}

// Validate notebook/sources, enhance the query, and retrieve fused top-K chunks from Qdrant.
async function prepareQuery(input: QueryRequest): Promise<PreparedQuery> {
  await requireNotebook(input.notebookId);
  const eligible = await resolveEligibleSources(input);
  if (eligible.ids.length === 0) return { kind: 'final', answer: eligible.emptyMessage, citations: [], insufficientEvidence: true };

  requireGroq();
  const history = await loadHistory(input.notebookId);
  const { chunks } = await retrieveWithQuadrant({
    notebookId: input.notebookId,
    sourceIds: eligible.ids,
    query: input.query,
    history,
  });
  if (!chunks.length) return { kind: 'final', answer: INSUFFICIENT, citations: [], insufficientEvidence: true };
  return { kind: 'ready', history, chunks };
}


function requireGroq(): void {
  if (!env.GROQ_API_KEY.trim()) throw new QueryError('GROQ_API_KEY is required to answer questions.', 503);
}
