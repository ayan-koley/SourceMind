interface Chunk {
  text: string;
  startSecond: number;
  endSecond: number;
  tokenCount: number;
}

interface BuildChunksOptions {
  units: SemanticUnit[];
  similarities: number[];
  threshold: number;
  maxTokens: number;
  targetTokens: number;
}

interface TranscriptSegment {
  text: string;
  startSecond: number;
  endSecond: number;
}

type SemanticUnit = TranscriptSegment; 

export type {
    SemanticUnit,
    Chunk,
    BuildChunksOptions,
    TranscriptSegment,
}