import { HuggingFaceTransformersEmbeddings } from '@langchain/community/embeddings/huggingface_transformers';
import { env } from '../config/clients.js';

let embeddings: HuggingFaceTransformersEmbeddings | undefined;

// Indexing and query search must embed with the same model, so both share this instance.
export function getEmbeddings(batchSize = 32): HuggingFaceTransformersEmbeddings {
  embeddings ??= new HuggingFaceTransformersEmbeddings({ model: env.EMBEDDING_MODEL, batchSize});
  return embeddings;
}
