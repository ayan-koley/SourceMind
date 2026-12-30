// calculate adjacent cosine similarities between embeddings
function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length) {
    throw new Error("Vectors must have equal dimensions");
  }

  let dotProduct = 0;
  let magnitudeA = 0;
  let magnitudeB = 0;

  for (let i = 0; i < a.length; i++) {
    dotProduct += a[i] * b[i];

    magnitudeA += a[i] * a[i];
    magnitudeB += b[i] * b[i];
  }

  const denominator = Math.sqrt(magnitudeA) * Math.sqrt(magnitudeB);

  if (denominator === 0) {
    throw new Error("Cannot calculate similarity for a zero vector");
  }

  return dotProduct / denominator;
}

function calculateAdjacentSimilarities(
  embeddings: number[][],
): number[] {
  const similarities: number[] = [];

  for (let i = 0; i < embeddings.length - 1; i++) {
    const similarity = cosineSimilarity(embeddings[i], embeddings[i + 1]);

    similarities.push(similarity);
  }

  return similarities;
}

export {
  calculateAdjacentSimilarities,
}