import { PDFParse } from 'pdf-parse';
import { Innertube } from 'youtubei.js';
import type { Source, SourceType } from '../generated/prisma/client.js';
import { env } from '../config/clients.js';
import { downloadSourceFile } from '../services/storage.service.js';

export type ParsedSource = {
  text: string;
  title: string;
  pdfPages?: Array<{ pageNumber: number; text: string }>;
  youtubeSegments?: Array<{ startMs: number; endMs: number; text: string }>;
};

function validateWebUrl(raw: string): URL {
  const url = new URL(raw);
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) {
    throw new Error('Only public HTTP(S) URLs without embedded credentials are supported.');
  }
  const host = url.hostname.toLowerCase();
  if (host === 'localhost' || host.endsWith('.localhost') || host === '::1' ||
      /^(10\.|127\.|169\.254\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(host) || host === '0.0.0.0') {
    throw new Error('Private and loopback URLs cannot be indexed.');
  }
  return url;
}

async function parsePdf(buffer: Buffer): Promise<{ text: string; pages: Array<{ pageNumber: number; text: string }> }> {
  const parser = new PDFParse({ data: buffer });
  try {
    const result = await parser.getText();
    return { text: result.text, pages: result.pages.map((page) => ({ pageNumber: page.num, text: page.text })) };
  }
  finally { await parser.destroy(); }
}

function getYoutubeVideoId(rawUrl: string): string {
  const url = new URL(rawUrl);
  const id = url.hostname.endsWith('youtu.be')
    ? url.pathname.split('/').filter(Boolean)[0]
    : url.searchParams.get('v') ?? url.pathname.match(/\/(?:embed|shorts|live)\/([^/?]+)/)?.[1];
  if (!id || !/^[a-zA-Z0-9_-]{11}$/.test(id)) throw new Error('Could not read a valid YouTube video ID from the URL.');
  return id;
}

function parseVttTimecode(value: string): number | undefined {
  const parts = value.trim().split(':');
  if (parts.length < 2 || parts.length > 3) return undefined;
  const seconds = Number(parts.pop());
  const minutes = Number(parts.pop());
  const hours = parts.length ? Number(parts.pop()) : 0;
  if (![hours, minutes, seconds].every(Number.isFinite)) return undefined;
  return Math.round((hours * 3_600 + minutes * 60 + seconds) * 1_000);
}

function decodeCaptionText(value: string): string {
  return value
    .replace(/<[^>]*>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_match, code: string) => String.fromCodePoint(Number(code)))
    .replace(/&#x([\da-f]+);/gi, (_match, code: string) => String.fromCodePoint(parseInt(code, 16)))
    .replace(/\s+/g, ' ')
    .trim();
}

function parseYoutubeVtt(vtt: string): Array<{ startMs: number; endMs: number; text: string }> {
  const lines = vtt.replace(/^\uFEFF/, '').split(/\r?\n/);
  const segments: Array<{ startMs: number; endMs: number; text: string }> = [];
  for (let i = 0; i < lines.length; i++) {
    const cue = lines[i]!.trim().match(/^((?:\d{2}:)?\d{2}:\d{2}\.\d{3})\s+-->\s+((?:\d{2}:)?\d{2}:\d{2}\.\d{3})/);
    if (!cue) continue;
    const startMs = parseVttTimecode(cue[1]!);
    const endMs = parseVttTimecode(cue[2]!);
    const textLines: string[] = [];
    while (i + 1 < lines.length && lines[i + 1]!.trim()) textLines.push(lines[++i]!);
    const text = decodeCaptionText(textLines.join(' '));
    if (startMs !== undefined && endMs !== undefined && endMs >= startMs && text) {
      segments.push({ startMs, endMs, text });
    }
  }
  return segments;
}

async function parseYoutube(url: string): Promise<ParsedSource> {
  const videoId = getYoutubeVideoId(url);
  let info;
  try {
    const client = await Innertube.create({ lang: 'en', retrieve_player: false });
    // Use Android player info and the caption-track URL instead of the failing get_transcript endpoint.
    info = await client.getBasicInfo(videoId, { client: 'ANDROID' });
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    throw new Error(`Could not load YouTube video metadata: ${detail}`);
  }

  const tracks = info.captions?.caption_tracks ?? [];
  const track = tracks.find((item) => item.language_code === 'en' && item.kind !== 'asr')
    ?? tracks.find((item) => item.language_code.startsWith('en'))
    ?? tracks.find((item) => item.language_code === 'en')
    ?? tracks[0];
  if (!track?.base_url) {
    const reason = info.playability_status?.reason;
    throw new Error(reason
      ? `YouTube did not provide captions: ${reason}`
      : 'YouTube returned no caption tracks; captions may be disabled or blocked for this video.');
  }

  const captionUrl = new URL(track.base_url);
  captionUrl.searchParams.set('fmt', 'vtt');
  let captionResponse: Response;
  try {
    captionResponse = await fetch(captionUrl, {
      headers: { 'accept-language': `${track.language_code},en;q=0.9` },
      signal: AbortSignal.timeout(30_000),
    });
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    throw new Error(`Could not download the YouTube caption track: ${detail}`);
  }
  if (!captionResponse.ok) {
    throw new Error(`YouTube caption download failed (HTTP ${captionResponse.status}).`);
  }
  const youtubeSegments = parseYoutubeVtt(await captionResponse.text());
  if (!youtubeSegments.length) throw new Error('No timestamped YouTube captions were found for this video.');
  return {
    text: youtubeSegments.map((segment) => segment.text).join(' '),
    title: info.basic_info.title || `YouTube video ${videoId}`,
    youtubeSegments,
  };
}

async function parseWeb(rawUrl: string): Promise<{ text: string; title: string }> {
  const url = validateWebUrl(rawUrl);
  if (!env.CRAWL4AI_API_KEY) throw new Error('CRAWL4AI_API_KEY is missing; add your Crawl4AI Cloud API key to apps/server/.env.');
  let response: Response;
  try {
    response = await fetch(`${env.CRAWL4AI_URL.replace(/\/$/, '')}/tools/scrape`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${env.CRAWL4AI_API_KEY}`,
      },
      body: JSON.stringify({ url: url.toString(), format: 'md' }),
      signal: AbortSignal.timeout(120_000),
    });
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    throw new Error(`Could not connect to Crawl4AI Cloud at ${env.CRAWL4AI_URL}: ${detail}.`);
  }
  if (!response.ok) {
    const detail = (await response.text()).slice(0, 500);
    throw new Error(`Crawl4AI Cloud request failed (HTTP ${response.status}): ${detail}`);
  }
  const payload: any = await response.json();
  const result = payload.data ?? payload;
  const text = result.markdown ?? result.content ?? result.extracted_content;
  if (typeof text !== 'string' || !text.trim()) throw new Error('Crawl4AI returned no readable page content.');
  const markdownTitle = text.match(/^#\s+(.+)$/m)?.[1]?.trim();
  return { text: text.trim(), title: result.title || result.metadata?.title || markdownTitle || url.hostname };
}

export async function parseSource(source: Source): Promise<ParsedSource> {
  let text: string;
  let title = source.title;
  let pdfPages: ParsedSource['pdfPages'];
  switch (source.type as SourceType) {
    case 'PDF': {
      if (!source.storageId) throw new Error('PDF source has no Cloudinary asset ID.');
      const result = await parsePdf(await downloadSourceFile(source.storageId, source.originalName));
      text = result.text;
      pdfPages = result.pages;
      break;
    }
    case 'TXT': {
      if (!source.storageId) throw new Error('Text source has no Cloudinary asset ID.');
      text = (await downloadSourceFile(source.storageId, source.originalName)).toString('utf8');
      break;
    }
    case 'YOUTUBE': {
      if (!source.url) throw new Error('YouTube source has no URL.');
      return parseYoutube(source.url);
    }
    case 'WEB': {
      if (!source.url) throw new Error('Web source has no URL.');
      const result = await parseWeb(source.url);
      text = result.text;
      title = result.title;
      break;
    }
    case 'RAW_TEXT':
      text = source.textContent ?? '';
      break;
    default:
      throw new Error(`Unsupported source type: ${source.type}`);
  }
  text = text.replace(/\u0000/g, '').trim();
  if (!text) throw new Error('No readable text was extracted from this source.');
  if (text.length > 5_000_000) throw new Error('Extracted content exceeds the 5 MB indexing limit.');
  return { text, title, ...(pdfPages ? { pdfPages } : {}) };
}
