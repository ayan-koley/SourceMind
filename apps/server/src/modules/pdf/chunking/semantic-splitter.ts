import type { Paragraph } from '../../ingestion/chunking/agentic-chunker.js';
import { splitTextUnits } from '../../text/chunking/split-text-units.js';

export async function prepareParagraphs(pages: ReadonlyArray<{ pageNumber: number; text: string }>): Promise<Paragraph[]> {
  const paragraphs: Paragraph[] = [];
  for (const page of pages) {
    for (const text of await splitTextUnits(page.text)) {
      paragraphs.push({ id: paragraphs.length, text, pageNumber: page.pageNumber });
    }
  }
  return paragraphs;
}
