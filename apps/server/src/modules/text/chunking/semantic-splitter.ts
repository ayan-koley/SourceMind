import type { Paragraph } from './agentic-chunker.js';
import { splitTextUnits } from './split-text-units.js';

export async function prepareTextParagraphs(text: string): Promise<Paragraph[]> {
  const paragraphs: Paragraph[] = [];
  const blocks = text.replace(/\r\n?/g, '\n').split(/\n[\t ]*\n+/);
  for (const block of blocks) {
    for (const segment of await splitTextUnits(block)) {
      paragraphs.push({ id: paragraphs.length, text: segment });
    }
  }
  return paragraphs;
}
