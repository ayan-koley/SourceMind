import { groq } from '@ai-sdk/groq';
import { generateText, Output } from 'ai';
import { env } from '../config/clients.js';
import { enhancementSchema, MAX_QUERY_VARIANTS, type HistoryMessage, type QueryEnhancement } from './rag.types.js';

// Render recent chat turns concisely (truncated to 500 chars per turn) for prompt context.
export function formatHistory(messages: HistoryMessage[]): string {
  if (!messages.length) return 'No previous messages.';
  return messages
    .map((message) => `${message.role === 'USER' ? 'User' : 'Assistant'}: ${message.content.slice(0, 500)}`)
    .join('\n');
}

// Combine the original question with LLM-generated rewrite, step-back, decomposed subqueries, and HyDE passage.
export async function buildSearchVariants(query: string, history: HistoryMessage[]): Promise<string[]> {
  const enhanced = await enhanceQuery(query, history);
  // Cap decomposed sub-questions at 3 so retrieval fan-out stays bounded.
  const subqueries = enhanced?.subqueries.map((item) => item.trim()).filter(Boolean).slice(0, 3) ?? [];
  return uniqueTexts([
    query,
    enhanced?.rewrittenQuery ?? '',
    enhanced?.stepBackQuery ?? '',
    ...subqueries,
    enhanced?.hypotheticalDocument ?? '',
  ]).slice(0, MAX_QUERY_VARIANTS);
}

// Generate four complementary retrieval transformations in one deterministic LLM call:
// 1. History-aware Query Rewriting: resolve pronouns/references into a standalone question.
// 2. Step-Back Prompting (Google): abstract specific details into a broader question about underlying concepts/principles.
// 3. Query Decomposition: split complex/multi-hop questions into 1-3 atomic, self-contained sub-questions.
// 4. HyDE (Hypothetical Document Embeddings): write a short source-like passage that answers the standalone question.
async function enhanceQuery(query: string, history: HistoryMessage[]): Promise<QueryEnhancement | null> {
  try {
    const result = await generateText({
      model: groq(env.GROQ_CHAT_MODEL),
      temperature: 0,
      maxOutputTokens: 800,
      output: Output.object({ schema: enhancementSchema }),
      providerOptions: { groq: { structuredOutputs: false } },
      system: [
        'You prepare retrieval queries for a private document collection.',
        'Return JSON with exactly four keys: rewrittenQuery, stepBackQuery, subqueries, and hypotheticalDocument.',
        '1) rewrittenQuery: Rewrite the current question into a clear, standalone question by resolving any pronouns, ellipsis, or references from the chat history. Base the next three fields on this standalone question.',
        '2) stepBackQuery (Step-Back Prompting): Step back from specific entities, edge cases, or narrow details to ask one broader, higher-level question about the underlying concept, principle, mechanism, or background context.',
        '3) subqueries (Query Decomposition): Break the standalone question into 1 to 3 atomic, self-contained sub-questions that each target one distinct fact or reasoning step. Return a single-item array if the question is already simple.',
        '4) hypotheticalDocument (HyDE): Write one neutral, factual, source-style passage (at most 120 words) that directly answers the standalone question as if excerpted from a textbook, article, or notes. Do not include meta-commentary or say it is hypothetical.',
      ].join(' '),
      prompt: `Chat history:\n${formatHistory(history)}\n\nCurrent question:\n${query}`,
    });
    return result.output ?? null;
  } catch (error) {
    // Degrade gracefully to searching with the raw user query if query enhancement fails.
    console.warn('Query enhancement failed; searching with the original question.', error instanceof Error ? error.message : error);
    return null;
  }
}

// Deduplicate query variants case-insensitively while preserving order and dropping blanks.
function uniqueTexts(texts: string[]): string[] {
  const seen = new Set<string>();
  const unique: string[] = [];
  for (const text of texts) {
    const trimmed = text.trim();
    const key = trimmed.toLowerCase();
    if (!trimmed || seen.has(key)) continue;
    seen.add(key);
    unique.push(trimmed);
  }
  return unique;
}
