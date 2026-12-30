/**
 * Main entry point for the YouTube module.
 */

import { calculateAdjacentSimilarities } from "./chunking/youtube.adjacentsimilarity.js";
import { buildChunks } from "./chunking/youtube.buildchunk.js";
import { buildSemanticUnits } from "./chunking/youtube.semanticunit.js";
import { calculateBoundaryThreshold } from "./chunking/youtube.threshold.js";
import { downloadYoutubeAudio } from "./youtube.audio.js";
import { embedSentences } from "./youtube.embed.js";
import { TranscriptSegment } from "./youtube.type.js";
import { transcribeAudio } from "./youtube.transcript.js";

export async function semanticTimestampChunker(
  segments: string | readonly TranscriptSegment[],
): Promise<TranscriptSegment[]> {
  const units = buildSemanticUnits(segments);
  if (!units.length) return [];
  if (units.length === 1) return units;

  const embeddings = await embedSentences(units.map((unit) => unit.text));
  const similarities = calculateAdjacentSimilarities(embeddings);
  const threshold = calculateBoundaryThreshold(similarities);
  const chunks = buildChunks({
    units,
    similarities,
    threshold,
    maxTokens: 600,
    targetTokens: 400,
  });

  return chunks.map(({ text, startSecond, endSecond }) => ({
    text,
    startSecond,
    endSecond,
  }));
}

async function youtubeIngestion(url: string): Promise<TranscriptSegment[]> {
  const audioPath = await downloadYoutubeAudio(url);
  const { segments } = await transcribeAudio(audioPath);
  return semanticTimestampChunker(segments);
}

export { youtubeIngestion };
