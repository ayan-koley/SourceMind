import { z } from 'zod';

// Retrieval and fusion constants:
// - TOP_K: final number of fused chunks passed to the LLM as grounded context.
// - CANDIDATES_PER_QUERY: top nearest neighbors fetched from Qdrant per query variant.
// - RRF_K: smoothing constant (60) for Reciprocal Rank Fusion so top ranks don't dominate excessively.
// - MAX_QUERY_VARIANTS: cap on total embedded search strings (original + rewrite + step-back + <=3 subqueries + HyDE).
// - HISTORY_LIMIT: recent chat turns loaded for coreference resolution and conversational continuity.
export const TOP_K = 8;
export const CANDIDATES_PER_QUERY = 15;
export const RRF_K = 60;
export const MAX_QUERY_VARIANTS = 7;
export const HISTORY_LIMIT = 8;

// User-facing fallback messages when a notebook has no ready sources or no relevant chunks are found.
export const NO_SOURCES = 'This notebook has no indexed sources yet. Add a source and wait until its status is READY.';
export const SOURCES_NOT_READY = 'None of the selected sources have finished indexing, so there is nothing to answer from.';
export const INSUFFICIENT = 'The indexed sources in this notebook do not contain enough information to answer that question.';

// Structured output schema for the 4-part query enhancement step:
// 1) rewrittenQuery: standalone question resolved against chat history.
// 2) stepBackQuery: high-level abstraction (Google Step-Back Prompting) about underlying concepts/principles.
// 3) subqueries: 1-3 atomic sub-questions (Query Decomposition) for multi-part/multi-hop questions.
// 4) hypotheticalDocument: fake source-style passage (HyDE) whose embedding matches real document chunks.
export const enhancementSchema = z.object({
  rewrittenQuery: z.string(),
  stepBackQuery: z.string(),
  subqueries: z.array(z.string()),
  hypotheticalDocument: z.string(),
});

// Schema for inline source citations persisted on assistant messages and returned by the API.
export const citationLocationSchema = z.object({
  startTime: z.string().optional(),
  endTime: z.string().optional(),
  startTimeSeconds: z.number().int().nonnegative().optional(),
  endTimeSeconds: z.number().int().nonnegative().optional(),
  pageNumber: z.number().int().positive().optional(),
  section: z.string().optional(),
  sectionAnchor: z.string().optional(),
}).partial();

export const citationSchema = z.object({
  marker: z.number().int().positive(),
  sourceId: z.string(),
  title: z.string(),
  url: z.string().nullable(),
  sourceType: z.string(),
  chunkIndex: z.number().int().nonnegative(),
  snippet: z.string(),
  score: z.number(),
  location: citationLocationSchema.nullable().optional(),
});

export type QueryEnhancement = z.infer<typeof enhancementSchema>;
export type CitationLocation = z.infer<typeof citationLocationSchema>;
export type Citation = z.infer<typeof citationSchema>;

export type QueryResult = {
  answer: string;
  citations: Citation[];
  messageId: string;
  userMessageId: string;
  insufficientEvidence: boolean;
};

export type ChatHistory = {
  messages: Array<{
    id: string;
    role: 'user' | 'assistant';
    content: string;
    citations: Citation[] | null;
    createdAt: string;
  }>;
  nextCursor: string | null;
};

export type HistoryMessage = { role: 'USER' | 'ASSISTANT'; content: string };

export type RankedChunk = {
  id: string;
  content: string;
  sourceId: string;
  title: string;
  url: string | null;
  sourceType: string;
  chunkIndex: number;
  location: CitationLocation | null;
};

export type ScoredChunk = RankedChunk & { score: number };

// Domain error carrying an HTTP status code so the controller can map failures cleanly.
export class QueryError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
    this.name = 'QueryError';
  }
}
