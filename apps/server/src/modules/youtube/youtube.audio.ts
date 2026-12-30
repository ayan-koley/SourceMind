// extract the audio and store into /upload/audio_id.mp3 file

import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { mkdir } from "node:fs/promises";
import path from "node:path";

const execFileAsync = promisify(execFile);

export async function downloadYoutubeAudio(url: string) {
  const outputDir = path.resolve("uploads/audio");

  await mkdir(outputDir, { recursive: true });

  const { stdout } = await execFileAsync("yt-dlp", [
    "--no-playlist",
    "-f",
    "bestaudio",
    "-x",
    "--audio-format",
    "mp3",
    "-o",
    path.join(outputDir, "%(id)s.%(ext)s"),
    "--print",
    "after_move:filepath",
    url,
  ]);

  return stdout.trim();
}
