import * as webvtt from "node-webvtt";

export interface TranscriptSegment  {
  text: string;
  startTime: number;
  endTime: number;
}
export interface SemanticUnit extends TranscriptSegment {}



function extractVTT(vttContent: string): TranscriptSegment[] {
  const parsed = webvtt.parse(vttContent);

  const segments: TranscriptSegment[] = parsed.cues
    .map((cue: webvtt.Cue) => {
      // Remove extra whitespace and normalize line breaks
      const cleanedText = cue.text
        // Remove common non-speech sound descriptions
        .replace(
          /\[(music|applause|laughter|laughing|clapping|silence|cheering|sighing|crying|coughing)\]/gi,
          ""
        )
        .replace(/\s+/g, " ")
        .trim();

      return {
        text: cleanedText,
        startTime: cue.start,
        endTime: cue.end,
      };
    })
    // Ignore empty subtitle cues
    .filter((segment: TranscriptSegment) => segment.text.length > 0);

  return segments;
}

export function buildSemanticUnits(
  vttContent: string
): SemanticUnit[] {

  const segments = extractVTT(vttContent);
  // A. Combine consecutive cue text
  let combinedText = "";

  const mappedSegments: {
    start: number;
    end: number;
    startTime: number;
    endTime: number;
  }[] = [];

  for (const segment of segments) {
    const text = segment.text.trim();

    if (!text) continue;

    if (combinedText.length > 0) {
      combinedText += " ";
    }

    const start = combinedText.length;

    combinedText += text;

    mappedSegments.push({
      start,
      end: combinedText.length,
      startTime: segment.startTime,
      endTime: segment.endTime
    });
  }

  // B. Detect sentence boundaries
  const segmenter = new Intl.Segmenter("en", {
    granularity: "sentence"
  });

  const detectedSentences = segmenter.segment(combinedText);

  const units: SemanticUnit[] = [];

  // C. Map sentences to original timestamps
  for (const sentence of detectedSentences) {
    const text = sentence.segment.trim();

    if (!text) continue;

    const start = sentence.index +
      sentence.segment.length -
      sentence.segment.trimStart().length;

    const end = start + text.length;

    const contributingSegments = mappedSegments.filter(
      segment => segment.start < end && segment.end > start
    );

    if (contributingSegments.length === 0) continue;

    units.push({
      text,
      startTime: contributingSegments[0].startTime,
      endTime: contributingSegments[contributingSegments.length - 1].endTime
    });
  }

  return units;
}