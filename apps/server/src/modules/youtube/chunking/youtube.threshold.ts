/**
 * calculate the adaptive threshold value for chunks
 */

function calculateBoundaryThreshold(similarities: number[]): number {
  if (similarities.length === 0) {
    throw new Error("No similarity scores provided");
  }

  // 1. Calculate mean
  const mean =
    similarities.reduce((sum, score) => sum + score, 0) / similarities.length;

  // 2. Calculate variance
  const variance =
    similarities.reduce((sum, score) => sum + Math.pow(score - mean, 2), 0) /
    similarities.length;

  // 3. Calculate standard deviation
  const standardDeviation = Math.sqrt(variance);

  // 4. Determine adaptive threshold
  const threshold = mean - standardDeviation;

  return threshold;
}

export {
    calculateBoundaryThreshold,
}