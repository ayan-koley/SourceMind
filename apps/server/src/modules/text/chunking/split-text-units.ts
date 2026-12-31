import { RecursiveCharacterTextSplitter } from '@langchain/textsplitters';

const splitter = new RecursiveCharacterTextSplitter({
  chunkSize: 900,
  chunkOverlap: 0,
  separators: ['\n\n', '\n', '. ', ' ', ''],
});

export async function splitTextUnits(text: string): Promise<string[]> {
  const clean = text.replace(/\u0000/g, '').trim();
  if (!clean) return [];
  return (await splitter.splitText(clean)).map(segment => segment.trim()).filter(Boolean);
}
