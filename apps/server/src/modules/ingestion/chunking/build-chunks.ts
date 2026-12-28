
import { getEncoding } from "js-tiktoken";

interface SemanticUnit {
  text: string;
  startSecond: number;
  endSecond: number;
}

export interface Chunk {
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

const encoding = getEncoding("cl100k_base");

function countTokens(text: string): number {
  return encoding.encode(text).length;
}

export function buildChunks({
  units,
  similarities,
  threshold,
  maxTokens,
  targetTokens,
}: BuildChunksOptions): Chunk[] {
  if (similarities.length !== Math.max(0, units.length - 1)) {
    throw new Error("Similarity count must equal units.length - 1");
  }

  const chunks: Chunk[] = [];

  let currentUnits: SemanticUnit[] = [];
  let currentTokens = 0;

  function saveChunk() {
    if (currentUnits.length === 0) return;

    chunks.push({
      text: currentUnits.map(unit => unit.text).join(" "),
      startSecond: currentUnits[0].startSecond,
      endSecond: currentUnits[currentUnits.length - 1].endSecond,
      tokenCount: currentTokens,
    });

    currentUnits = [];
    currentTokens = 0;
  }

  for (let i = 0; i < units.length; i++) {
    const unit = units[i];
    const unitTokens = countTokens(unit.text);

    // Check whether adding this sentence exceeds the maximum.
    if (
      currentUnits.length > 0 &&
      currentTokens + unitTokens > maxTokens
    ) {
      saveChunk();
    }

    currentUnits.push(unit);
    currentTokens += unitTokens;

    // Check the similarity with the next adjacent sentence.
    const isLastUnit = i === units.length - 1;

    if (isLastUnit) {
      saveChunk();
      break;
    }

    const isSemanticBoundary = similarities[i] < threshold;

    // Finish the chunk at a semantic boundary.
    if (isSemanticBoundary) {
      saveChunk();
      continue;
    }

    // Finish the chunk if it has reached the target size.
    if (currentTokens >= targetTokens) {
      saveChunk();
    }
  }

  return chunks;
}

