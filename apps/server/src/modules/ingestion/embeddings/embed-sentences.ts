import 'dotenv/config';
import { getEmbeddings } from "../../../services/embeddings.js";

export async function embedSentences(
  sentences: string[]
): Promise<number[][]> {
  if (sentences.length === 0) {
    return [];
  }

  const embeddings: number[][] = [];

  // Process sentences in batches
  const batchSize = 50;

  for (let i = 0; i < sentences.length; i += batchSize) {
    const batch = sentences.slice(i, i + batchSize);

    const response = await getEmbeddings(batchSize).embedDocuments(batch);
    embeddings.push(...response);
  }

  return embeddings;
}