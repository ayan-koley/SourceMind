// import type { TranscriptSegment } from "../ingestion/transcript/build-semantic-units.js";

// function formatTimestamp(seconds: number): string {
//   const totalMilliseconds = Math.max(0, Math.round(seconds * 1000));

//   const hours = Math.floor(totalMilliseconds / 3_600_000);
//   const minutes = Math.floor((totalMilliseconds % 3_600_000) / 60_000);
//   const secs = Math.floor((totalMilliseconds % 60_000) / 1000);
//   const milliseconds = totalMilliseconds % 1000;

//   return [
//     String(hours).padStart(2, "0"),
//     String(minutes).padStart(2, "0"),
//     String(secs).padStart(2, "0"),
//   ].join(":") + `.${String(milliseconds).padStart(3, "0")}`;
// }

// export function generateVTT(segments: TranscriptSegment[]): string {
//   const validSegments = segments.filter(
//     (segment) =>
//       typeof segment.text === "string" &&
//       segment.text.trim().length > 0 &&
//       Number.isFinite(segment.start) &&
//       Number.isFinite(segment.end) &&
//       segment.start >= 0 &&
//       segment.end > segment.start
//   );

//   const cues = validSegments.map((segment, index) => {
//     const text = segment.text
//       .trim()
//       .replace(/-->/g, "→")
//       .replace(/\s+/g, " ");

//     return `${index + 1}
// ${formatTimestamp(segment.start)} --> ${formatTimestamp(segment.end)}
// ${text}`;
//   });

//   return `WEBVTT\n\n${cues.join("\n\n")}`;
// }