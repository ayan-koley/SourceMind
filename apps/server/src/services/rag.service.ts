import { env } from '../config/clients.js';
import type { QueryRequest } from '../schemas/index.js';
import { generateGroundedAnswer, streamGroundedAnswer } from './answer.service.js';
import { listChatHistory, loadHistory, persistExchange, requireNotebook, resolveEligibleSources } from './chat-history.service.js';
import { buildSearchVariants } from './query-enhancement.service.js';
import {
  INSUFFICIENT,
  QueryError,
  type ChatHistory,
  type Citation,
  type HistoryMessage,
  type QueryResult,
  type ScoredChunk,
} from './rag.types.js';
import { fuseByReciprocalRank, searchNotebook, toCitations } from './retrieval.service.js';

// Re-export public query types, errors, and helpers so controllers and tests have one clean entrypoint.
export { fuseByReciprocalRank, listChatHistory, QueryError, type ChatHistory, type Citation, type QueryResult };

type PreparedQuery =
  | { kind: 'final'; answer: string; citations: Citation[]; insufficientEvidence: true }
  | { kind: 'ready'; history: HistoryMessage[]; chunks: ScoredChunk[] };

// Non-streaming query entrypoint: retrieve grounded chunks, generate an answer, and persist both turns.
export async function answerQuery(input: QueryRequest): Promise<QueryResult> {
  const prepared = await prepareQuery(input);
  // Short-circuit without calling the answer LLM when no sources are ready or retrieval found nothing.
  if (prepared.kind === 'final') return persistExchange(input, prepared.answer, prepared.citations, true);
  const answer = await generateGroundedAnswer(input.query, prepared.history, prepared.chunks);
  return persistExchange(input, answer, toCitations(prepared.chunks, answer), false);
}

// Streaming query entrypoint: emit token deltas via onDelta while building the final persisted response.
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
  const variants = await buildSearchVariants(input.query, history);
  const chunks = await searchNotebook(input.notebookId, variants, eligible.ids);
  if (!chunks.length) return { kind: 'final', answer: INSUFFICIENT, citations: [], insufficientEvidence: true };
  return { kind: 'ready', history, chunks };
}

// Fail fast with 503 if Groq credentials are missing before calling any LLM endpoints.
function requireGroq(): void {
  if (!env.GROQ_API_KEY.trim()) throw new QueryError('GROQ_API_KEY is required to answer questions.', 503);
}
