import { citationLocationSchema, type Citation, type RankedChunk, type ScoredChunk } from './rag.types.js';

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

// Extract and validate a RankedChunk from a Qdrant point payload, discarding malformed records.
export function readChunk(payload: Record<string, unknown> | null | undefined, id: string): RankedChunk | undefined {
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
