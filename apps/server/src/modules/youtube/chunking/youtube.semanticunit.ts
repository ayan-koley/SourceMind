/**
 * make a sentence from the transcript segments
 */

import type { TranscriptSegment, SemanticUnit } from "../youtube.type.js";
import webvtt from "node-webvtt";

// clean noise from the vtt
function cleanText(text: string): string {
  return text
    .replace(
      /\[(music|applause|laughter|laughing|clapping|silence|cheering|sighing|crying|coughing)\]/gi,
      "",
    )
    .replace(/\s+/g, " ")
    .trim();
}

// extract the vtt string into transcript segments
function extractVTT(vttContent: string): TranscriptSegment[] {
  return webvtt
    .parse(vttContent)
    .cues.map((cue) => ({
      text: cleanText(cue.text),
      startSecond: cue.start,
      endSecond: cue.end,
    }))
    .filter((segment) => segment.text.length > 0);
}

// build semantic units after clean the transcript segments
function buildSemanticUnits(
  input: string | readonly TranscriptSegment[],
): SemanticUnit[] {
  const segments = typeof input === "string" ? extractVTT(input) : input;
  let combinedText = "";
  const mappedSegments: Array<{
    start: number;
    end: number;
    startSecond: number;
    endSecond: number;
  }> = [];

  for (const segment of segments) {
    const text = cleanText(segment.text);
    if (
      !text ||
      !Number.isFinite(segment.startSecond) ||
      !Number.isFinite(segment.endSecond) ||
      segment.startSecond < 0 ||
      segment.endSecond < segment.startSecond
    )
      continue;

    if (combinedText) combinedText += " ";
    const start = combinedText.length;
    combinedText += text;
    mappedSegments.push({
      start,
      end: combinedText.length,
      startSecond: segment.startSecond,
      endSecond: segment.endSecond,
    });
  }

  const segmenter = new Intl.Segmenter("en", { granularity: "sentence" });
  const units: SemanticUnit[] = [];
  let firstCandidate = 0;

  for (const sentence of segmenter.segment(combinedText)) {
    const text = sentence.segment.trim();
    if (!text) continue;
    const start =
      sentence.index +
      sentence.segment.length -
      sentence.segment.trimStart().length;
    const end = start + text.length;

    while (
      firstCandidate < mappedSegments.length &&
      mappedSegments[firstCandidate]!.end <= start
    ) {
      firstCandidate++;
    }
    const contributing = [];
    for (
      let i = firstCandidate;
      i < mappedSegments.length && mappedSegments[i]!.start < end;
      i++
    ) {
      contributing.push(mappedSegments[i]!);
    }
    if (!contributing.length) continue;
    units.push({
      text,
      startSecond: contributing[0]!.startSecond,
      endSecond: Math.max(...contributing.map((segment) => segment.endSecond)),
    });
  }
  return units;
}


export {
    cleanText,
    extractVTT,
    buildSemanticUnits,
}