import { extractVTT, type TranscriptSegment } from '../ingestion/transcript/build-semantic-units.js';

// Accept caption content supplied by the user or an authorized integration.
export function parseYoutubeCaptions(vtt: string): TranscriptSegment[] {
  const content = vtt.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').trim();
  if (!/^WEBVTT(?:[ \t].*)?(?:\n|$)/.test(content)) {
    throw new Error('Expected a WebVTT caption file beginning with WEBVTT.');
  }
  let segments: TranscriptSegment[];
  try {
    segments = extractVTT(content).map(segment => ({
      ...segment,
      text: segment.text.replace(/<[^>]*>/g, '').replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<').replace(/&gt;/g, '>').trim(),
    })).filter(segment => segment.text && Number.isFinite(segment.startSecond) &&
      Number.isFinite(segment.endSecond) && segment.startSecond >= 0 &&
      segment.endSecond > segment.startSecond);
  } catch (error) {
    throw new Error('Could not parse the WebVTT captions.', { cause: error });
  }
  if (!segments.length) throw new Error('The WebVTT file contains no readable timed captions.');
  return segments;
}
