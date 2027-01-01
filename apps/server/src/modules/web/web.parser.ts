import { env } from '../../config/clients.js';

export function validateWebUrl(raw: string): URL {
  const url = new URL(raw);
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) {
    throw new Error('Only public HTTP(S) URLs without embedded credentials are supported.');
  }
  const host = url.hostname.toLowerCase();
  if (
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host === '::1' ||
    /^(10\.|127\.|169\.254\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(host) ||
    host === '0.0.0.0'
  ) {
    throw new Error('Private and loopback URLs cannot be indexed.');
  }
  return url;
}

export async function parseWeb(rawUrl: string): Promise<{ text: string; title: string }> {
  const url = validateWebUrl(rawUrl);
  if (!env.CRAWL4AI_API_KEY) {
    throw new Error('CRAWL4AI_API_KEY is missing; add your Crawl4AI Cloud API key to apps/server/.env.');
  }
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
  if (typeof text !== 'string' || !text.trim()) {
    throw new Error('Crawl4AI returned no readable page content.');
  }
  const markdownTitle = text.match(/^#\s+(.+)$/m)?.[1]?.trim();
  return {
    text: text.trim(),
    title: result.title || result.metadata?.title || markdownTitle || url.hostname,
  };
}
