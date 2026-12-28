import "dotenv/config";
import { groq } from "@ai-sdk/groq";
import { transcribe } from "ai";
import { readFile } from "node:fs/promises";
import type { TranscriptSegment } from "../transcript/build-semantic-units.js";

function formatTimestamp(seconds: number): string {
  const ms = Math.max(0, Math.round(seconds * 1000));
  const hours = Math.floor(ms / 3600000);
  const minutes = Math.floor((ms % 3600000) / 60000);
  const secs = Math.floor((ms % 60000) / 1000);
  const pad = (value: number, length = 2) => String(value).padStart(length, "0");
  return `${pad(hours)}:${pad(minutes)}:${pad(secs)}.${pad(ms % 1000, 3)}`;
}

export function generateVTT(segments: readonly TranscriptSegment[]): string {
  const cues = segments
    .filter(s => s.text.trim() && Number.isFinite(s.startSecond) &&
      Number.isFinite(s.endSecond) && s.startSecond >= 0 && s.endSecond > s.startSecond)
    .map(s => `${formatTimestamp(s.startSecond)} --> ${formatTimestamp(s.endSecond)}\n${s.text.trim().replace(/-->/g, "→").replace(/\s+/g, " ")}`);
  return `WEBVTT\n\n${cues.join("\n\n")}\n`;
}

export async function transcribeAudio(audioPath: string): Promise<{
  vtt: string;
  segments: TranscriptSegment[];
}> {
  const audio = await readFile(audioPath);
  const result = await transcribe({
    model: groq.transcription("whisper-large-v3-turbo"),
    audio,
    providerOptions: {
      groq: {
        language: "en",
        responseFormat: "verbose_json",
        timestampGranularities: ["segment"],
      },
    },
  });

  const segments = result.segments.map(({ text, startSecond, endSecond }) => ({
    text: text.trim(), startSecond, endSecond,
  })).filter(s => s.text.length > 0 && Number.isFinite(s.startSecond) &&
    Number.isFinite(s.endSecond) && s.startSecond >= 0 && s.endSecond > s.startSecond);

  return { vtt: generateVTT(segments), segments };
}
