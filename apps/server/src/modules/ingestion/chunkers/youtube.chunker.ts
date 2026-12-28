import { buildSemanticUnits, type TranscriptSegment } from "../transcript/build-semantic-units.js";
import { embedSentences } from "../embeddings/embed-sentences.js";
import { buildChunks, calculateAdjacentSimilarities, calculateBoundaryThreshold } from "../chunking/index.js";
import { downloadYoutubeAudio } from "../youtube/youtube-audio.service.js";
import { transcribeAudio } from "../youtube/youtube.transcribe.js";
import { formatTime, storeChunkDocuments } from "../../../services/chunk-storage.service.js";

export async function semanticTimestampChunker(
  segments: string | readonly TranscriptSegment[]
): Promise<TranscriptSegment[]> {
  const units = buildSemanticUnits(segments);
  if (!units.length) return [];
  if (units.length === 1) return units;

  const embeddings = await embedSentences(units.map(unit => unit.text));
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
    text, startSecond, endSecond,
  }));
}

export async function chunkYoutube(url: string): Promise<TranscriptSegment[]> {
  const audioPath = await downloadYoutubeAudio(url);
  const { segments } = await transcribeAudio(audioPath);
  return semanticTimestampChunker(segments);
}

export async function storeYoutubeChunks(
  source: { id: string; notebookId: string; title: string; url: string | null },
  chunks: readonly TranscriptSegment[],
): Promise<number> {
  const documents = chunks.map(({ text, startSecond, endSecond }) => {
    const startTimeSeconds = Math.floor(startSecond);
    const endTimeSeconds = Math.ceil(endSecond);
    return {
      pageContent: text,
      metadata: {
        sourceId: source.id,
        notebookId: source.notebookId,
        sourceType: "youtube",
        pageTitle: source.title,
        url: source.url,
        location: {
          startTimeSeconds,
          endTimeSeconds,
          startTime: formatTime(startTimeSeconds),
          endTime: formatTime(endTimeSeconds),
        },
      },
    };
  });
  return storeChunkDocuments(source, documents);
}
