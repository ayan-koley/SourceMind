import { PDFParse } from 'pdf-parse';
import { YoutubeLoader } from '@langchain/community/document_loaders/web/youtube';
import type { Source, SourceType } from '../generated/prisma/client.js';
import { env } from '../config/clients.js';
import { downloadSourceFile } from '../services/storage.service.js';

export type ParsedSource = { text: string; title: string };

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

async function parsePdf(buffer: Buffer): Promise<string> {
  const parser = new PDFParse({ data: buffer });
  try { return (await parser.getText()).text; }
  finally { await parser.destroy(); }
}

async function parseYoutube(url: string): Promise<string> {
  const docs = await YoutubeLoader.createFromUrl(url, { language: 'en', addVideoInfo: true }).load();
  return docs.map((doc) => doc.pageContent).join('\n\n');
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
  return { text: text.trim(), title: result.title || result.metadata?.title || url.hostname };
}

export async function parseSource(source: Source): Promise<ParsedSource> {
  let text: string;
  let title = source.title;
  switch (source.type as SourceType) {
    case 'PDF': {
      if (!source.storageId) throw new Error('PDF source has no Cloudinary asset ID.');
      text = await parsePdf(await downloadSourceFile(source.storageId, source.originalName));
      break;
    }
    case 'TXT': {
      if (!source.storageId) throw new Error('Text source has no Cloudinary asset ID.');
      text = (await downloadSourceFile(source.storageId, source.originalName)).toString('utf8');
      break;
    }
    case 'YOUTUBE': {
      if (!source.url) throw new Error('YouTube source has no URL.');
      text = await parseYoutube(source.url);
      break;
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
  return { text, title };
}
