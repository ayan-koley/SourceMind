import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdtemp, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const execFileAsync = promisify(execFile);

// Convert a local media file into a mono, 16 kHz WAV file.
export async function extractAudio(input: string, output: string): Promise<string> {
  const outputPath = resolve(output);
  await execFileAsync(process.env.FFMPEG_PATH || 'ffmpeg', [
    '-nostdin', '-hide_banner', '-loglevel', 'error',
    '-i', resolve(input), '-vn', '-ac', '1', '-ar', '16000',
    '-c:a', 'pcm_s16le', '-y', outputPath,
  ], { timeout: 30 * 60_000, maxBuffer: 4 * 1024 * 1024 });
  return outputPath;
}

// Download audio from an authorized YouTube video and convert it to WAV.
export async function extractYoutubeAudio(videoId: string, output: string): Promise<string> {
  if (!/^[a-zA-Z0-9_-]{11}$/.test(videoId)) throw new Error('Invalid YouTube video ID.');
  const directory = await mkdtemp(join(tmpdir(), 'sourcemind-audio-'));
  try {
    await execFileAsync(process.env.YTDLP_PATH || 'yt-dlp', [
      '--ignore-config', '--no-playlist', '--no-progress', '-f', 'bestaudio',
      '-o', 'audio.%(ext)s', '--', `https://www.youtube.com/watch?v=${videoId}`,
    ], { cwd: directory, timeout: 30 * 60_000, maxBuffer: 4 * 1024 * 1024 });
    const audioFile = (await readdir(directory)).find((name) => /^audio\.[a-zA-Z0-9]+$/.test(name));
    if (!audioFile) throw new Error('YouTube audio download produced no file.');
    return await extractAudio(join(directory, audioFile), output);
  } finally {
    await rm(directory, { recursive: true, force: true }).catch(() => undefined);
  }
}
