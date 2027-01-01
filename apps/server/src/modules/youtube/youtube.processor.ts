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
import { parseYoutubeCaptions } from "./youtube.captions.js";
import { storeYoutubeChunks } from "../ingestion/chunkers/youtube.chunker.js";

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

export async function indexYoutubeCaptions(
  source: { id: string; notebookId: string; title: string; url: string | null },
  vtt: string,
): Promise<number> {
  return indexYoutubeTranscript(source, parseYoutubeCaptions(vtt));
}

export async function indexYoutubeTranscript(
  source: { id: string; notebookId: string; title: string; url: string | null },
  segments: readonly TranscriptSegment[],
): Promise<number> {
  if (!segments.length) throw new Error('No timestamped YouTube captions are available.');
  const chunks = await semanticTimestampChunker(segments);
  return storeYoutubeChunks(source, chunks);
}
