import { env, qdrant } from '../config/clients.js';
import { getEmbeddings } from './embeddings.js';
import {
  CANDIDATES_PER_QUERY,
  citationLocationSchema,
  QueryError,
  RRF_K,
  TOP_K,
  type Citation,
  type RankedChunk,
  type ScoredChunk,
} from './rag.types.js';

type Ranked<T extends { id: string }> = T & { score: number };

// Reciprocal rank fusion merges several ordered lists without depending on raw similarity scores.
export function fuseByReciprocalRank<T extends { id: string }>(rankings: T[][], topK: number, rrfK = RRF_K): Ranked<T>[] {
  const fused = new Map<string, Ranked<T>>();
  for (const ranking of rankings) {
    ranking.forEach((item, index) => {
      // Score each chunk by 1 / (k + rank), where rank is 1-based (index + 1).
      const score = 1 / (rrfK + index + 1);
      const existing = fused.get(item.id);
      // Accumulate scores across every query variant that retrieved this same chunk.
      if (existing) existing.score += score;
      else fused.set(item.id, { ...item, score });
    });
  }
  // Sort descending by fused RRF score and keep only the top K chunks for the answer prompt.
  return [...fused.values()].sort((left, right) => right.score - left.score).slice(0, topK);
}

// Embed all query variants with the shared local Hugging Face model, search Qdrant in parallel, and fuse via RRF.
export async function searchNotebook(notebookId: string, variants: string[], sourceIds: string[]): Promise<ScoredChunk[]> {
  const collection = await qdrant.collectionExists(env.QDRANT_COLLECTION);
  if (!collection.exists || !variants.length || !sourceIds.length) return [];

  let vectors: number[][];
  try {
    // Use the exact same embedding model used at index time so vectors live in the same space.
    vectors = await getEmbeddings().embedDocuments(variants);
  } catch (error) {
    console.error('Query embedding failed:', error);
    throw new QueryError('Could not embed the question.', 502);
  }

  // Run one notebook- and source-scoped Qdrant vector search per query variant, then fuse rankings with RRF.
  const rankings = await Promise.all(vectors.map((vector) => searchVariant(notebookId, sourceIds, vector)));
  return fuseByReciprocalRank(rankings.map((ranking) => ranking.filter((chunk) => chunk.content.length > 0)), TOP_K);
}

// Convert fused top-K chunks into 1-based citation objects matching the [1], [2], ... prompt markers.
export function toCitations(chunks: ScoredChunk[], answer: string): Citation[] {
  // Return only retrieved excerpts the generated answer actually cited.
  const citedMarkers = new Set([...answer.matchAll(/\[(\d+)\]/g)].map((match) => Number(match[1])));
  return chunks.flatMap((chunk, index) => {
    const marker = index + 1;
    if (!citedMarkers.has(marker)) return [];
    return [{
    marker,
    sourceId: chunk.sourceId,
    title: chunk.title,
    url: citationUrl(chunk),
    sourceType: chunk.sourceType,
    chunkIndex: chunk.chunkIndex,
    snippet: chunk.content.replace(/\s+/g, ' ').trim().slice(0, 280),
    score: Math.round(chunk.score * 1_000_000) / 1_000_000,
    location: chunk.location,
    }];
  });
}

// Make YouTube citations open at the first second covered by the retrieved chunk.
function citationUrl(chunk: ScoredChunk): string | null {
  if (!chunk.url) return null;
  if (chunk.sourceType !== 'youtube' || chunk.location?.startTimeSeconds === undefined) return chunk.url;
  try {
    const url = new URL(chunk.url);
    url.searchParams.set('t', String(chunk.location.startTimeSeconds));
    return url.toString();
  } catch {
    return chunk.url;
  }
}

// Query Qdrant for the top candidate chunks matching a single embedded query variant within allowed sources.
async function searchVariant(notebookId: string, sourceIds: string[], vector: number[]): Promise<RankedChunk[]> {
  try {
    const response = await qdrant.query(env.QDRANT_COLLECTION, {
      query: vector,
      limit: CANDIDATES_PER_QUERY,
      with_payload: true,
      filter: {
        must: [
          { key: 'notebookId', match: { value: notebookId } },
          { key: 'sourceId', match: { any: sourceIds } },
        ],
      },
    });
    return response.points.flatMap((point) => {
      const chunk = readChunk(point.payload, String(point.id));
      return chunk ? [chunk] : [];
    });
  } catch (error) {
    console.error('Qdrant search failed:', error);
    throw new QueryError('Could not search indexed sources.', 502);
  }
}

// Extract and validate a RankedChunk from a Qdrant point payload, discarding malformed records.
function readChunk(payload: Record<string, unknown> | null | undefined, id: string): RankedChunk | undefined {
  if (!payload || typeof payload.content !== 'string' || typeof payload.sourceId !== 'string') return undefined;
  const metadata = payload.metadata && typeof payload.metadata === 'object' ? (payload.metadata as Record<string, unknown>) : {};
  return {
    id,
    content: payload.content,
    sourceId: payload.sourceId,
    title: typeof metadata.pageTitle === 'string' && metadata.pageTitle.trim() ? metadata.pageTitle : 'Untitled source',
    url: typeof metadata.url === 'string' ? metadata.url : null,
    sourceType: typeof metadata.sourceType === 'string' ? metadata.sourceType : 'source',
    chunkIndex: typeof metadata.chunkIndex === 'number' && Number.isInteger(metadata.chunkIndex) ? metadata.chunkIndex : 0,
    location: metadata.location && typeof metadata.location === 'object'
      ? citationLocationSchema.safeParse(metadata.location).data ?? null
      : null,
  };
}
