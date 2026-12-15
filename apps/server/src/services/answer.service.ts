import { groq } from '@ai-sdk/groq';
import { generateText, streamText } from 'ai';
import { env } from '../config/clients.js';
import { formatHistory } from './query-enhancement.service.js';
import { INSUFFICIENT, QueryError, type HistoryMessage, type ScoredChunk } from './rag.types.js';

// Generate a complete grounded answer in one shot when streaming is disabled.
export async function generateGroundedAnswer(query: string, history: HistoryMessage[], chunks: ScoredChunk[]): Promise<string> {
  try {
    const result = await generateText({
      model: groq(env.GROQ_CHAT_MODEL),
      temperature: 0.2,
      maxOutputTokens: 1_200,
      system: groundedSystemPrompt(),
      prompt: groundedPrompt(query, history, chunks),
    });
    const answer = result.text.trim();
    return answer || INSUFFICIENT;
  } catch (error) {
    console.error('Answer generation failed:', error);
    throw new QueryError('Could not generate an answer.', 502);
  }
}

// Stream grounded answer tokens to the caller via onDelta and return the full trimmed text for persistence.
export async function streamGroundedAnswer(
  query: string,
  history: HistoryMessage[],
  chunks: ScoredChunk[],
  onDelta: (text: string) => void,
): Promise<string> {
  try {
    const result = streamText({
      model: groq(env.GROQ_CHAT_MODEL),
      temperature: 0.2,
      maxOutputTokens: 1_200,
      system: groundedSystemPrompt(),
      prompt: groundedPrompt(query, history, chunks),
    });
    for await (const delta of result.textStream) onDelta(delta);
    const answer = (await result.text).trim();
    return answer || INSUFFICIENT;
  } catch (error) {
    console.error('Answer streaming failed:', error);
    throw new QueryError('Could not generate an answer.', 502);
  }
}

// System instructions enforcing strict source-only grounding and inline [n] citation markers.
function groundedSystemPrompt(): string {
  return [
    'You are SourceMind, a research assistant.',
    'Answer only from the numbered source excerpts. Do not use outside knowledge.',
    'Earlier chat turns only clarify what the user is asking. They are not sources.',
    'When the excerpts support a claim, cite them inline with markers such as [1] or [2].',
    'Use only marker numbers that appear in the excerpts.',
    'For YouTube citations, include the supplied timestamp range immediately after the marker, for example [1] (01:23–01:45).',
    'For web citations, include the supplied section heading after the marker when one is available.',
    'For PDF citations, include the supplied page number after the marker when one is available.',
    'If the excerpts do not contain the answer, say that the indexed sources do not contain enough information.',
  ].join(' ');
}

// Format chat history, numbered source excerpts, and the user's question into the final LLM prompt.
function groundedPrompt(query: string, history: HistoryMessage[], chunks: ScoredChunk[]): string {
  const excerpts = chunks
    .map((chunk, index) => {
      const locationDetails = chunk.location?.startTime && chunk.location.endTime
        ? `Time: ${chunk.location.startTime}–${chunk.location.endTime}`
        : chunk.location?.section
          ? `Section: ${chunk.location.section}`
          : chunk.location?.pageNumber
            ? `Page: ${chunk.location.pageNumber}`
            : undefined;
      const location = [chunk.title, chunk.sourceType, locationDetails, chunk.url].filter(Boolean).join(' | ');
      return `[${index + 1}] ${location}\n${chunk.content}`;
    })
    .join('\n\n');
  return `Chat history:\n${formatHistory(history)}\n\nSource excerpts:\n${excerpts}\n\nQuestion:\n${query}`;
}
