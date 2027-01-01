import { indexYoutubeCaptions, indexYoutubeTranscript } from '../../modules/youtube/youtube.processor.js';
import type { TranscriptSegment } from '../../modules/youtube/youtube.type.js';

export async function indexYoutube(source: {
  id: string;
  notebookId: string;
  title: string;
  url: string | null;
  textContent?: string | null;
}, segments?: readonly TranscriptSegment[]): Promise<number> {
  if (!source.url) throw new Error('YouTube source has no URL.');
  if (source.textContent) return indexYoutubeCaptions(source, source.textContent);

  if (!segments) throw new Error('YouTube captions are required for indexing.');
  return indexYoutubeTranscript(source, segments);
}
