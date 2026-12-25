import { z } from 'zod';
import { prisma } from '../config/clients.js';
import type { Prisma } from '../generated/prisma/client.js';
import type { QueryRequest } from '../schemas/index.js';
import {
  citationSchema,
  HISTORY_LIMIT,
  NO_SOURCES,
  QueryError,
  SOURCES_NOT_READY,
  type ChatHistory,
  type Citation,
  type HistoryMessage,
  type QueryResult,
} from './rag.types.js';

// Ensure the target notebook exists before running retrieval or reading history.
export async function requireNotebook(notebookId: string): Promise<void> {
  const notebook = await prisma.notebook.findUnique({ where: { id: notebookId }, select: { id: true } });
  if (!notebook) throw new QueryError('Notebook not found.', 404);
}

// Determine which READY source IDs in the notebook may be searched (all READY sources or a validated subset).
export async function resolveEligibleSources(input: QueryRequest): Promise<{ ids: string[]; emptyMessage: string }> {
  const requested = [...new Set(input.sourceIds ?? [])];
  if (requested.length) {
    // Verify every explicitly requested sourceId belongs to this notebook to prevent cross-notebook leakage.
    const owned = await prisma.source.findMany({
      where: { notebookId: input.notebookId, id: { in: requested } },
      select: { id: true, status: true },
    });
    if (owned.length !== requested.length) throw new QueryError('One or more sourceIds do not belong to this notebook.', 400);
    return { ids: owned.filter((source) => source.status === 'READY').map((source) => source.id), emptyMessage: SOURCES_NOT_READY };
  }
  // When no sourceIds filter is given, include every READY source in the notebook.
  const ready = await prisma.source.findMany({
    where: { notebookId: input.notebookId, status: 'READY' },
    select: { id: true },
  });
  return { ids: ready.map((source) => source.id), emptyMessage: NO_SOURCES };
}

// Load the most recent chat turns in chronological order for query rewriting and answer context.
export async function loadHistory(notebookId: string): Promise<HistoryMessage[]> {
  const messages = await prisma.chatMessage.findMany({
    where: { notebookId },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    take: HISTORY_LIMIT,
    select: { role: true, content: true },
  });
  return messages.reverse();
}

// Atomically save both the user question and assistant response (with citations) in PostgreSQL.
export async function persistExchange(
  input: QueryRequest,
  answer: string,
  citations: Citation[],
  insufficientEvidence: boolean,
): Promise<QueryResult> {
  const [userMessage, assistantMessage] = await prisma.$transaction([
    prisma.chatMessage.create({ data: { notebookId: input.notebookId, role: 'USER', content: input.query } }),
    prisma.chatMessage.create({
      data: {
        notebookId: input.notebookId,
        role: 'ASSISTANT',
        content: answer,
        citations: citations as Prisma.InputJsonValue,
      },
    }),
  ]);
  return { answer, citations, messageId: assistantMessage.id, userMessageId: userMessage.id, insufficientEvidence };
}

// Return cursor-paginated chat history for a notebook, ordered oldest-first within each page.
export async function listChatHistory(notebookId: string, limit: number, cursor?: string): Promise<ChatHistory> {
  await requireNotebook(notebookId);
  // Resolve the cursor message timestamp and ID so keyset pagination stays stable across ties.
  const cursorMessage = cursor
    ? await prisma.chatMessage.findFirst({ where: { id: cursor, notebookId }, select: { id: true, createdAt: true } })
    : null;
  if (cursor && !cursorMessage) throw new QueryError('History cursor was not found in this notebook.', 400);

  // Fetch limit + 1 rows newest-first to detect whether an older page exists.
  const rows = await prisma.chatMessage.findMany({
    where: {
      notebookId,
      ...(cursorMessage
        ? {
            OR: [
              { createdAt: { lt: cursorMessage.createdAt } },
              { createdAt: cursorMessage.createdAt, id: { lt: cursorMessage.id } },
            ],
          }
        : {}),
    },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    take: limit + 1,
    select: { id: true, role: true, content: true, citations: true, createdAt: true },
  });
  const hasMore = rows.length > limit;
  // Reverse the slice so messages are returned chronologically (oldest -> newest) for display.
  const page = rows.slice(0, limit).reverse();
  return {
    messages: page.map((message) => ({
      id: message.id,
      role: message.role === 'USER' ? 'user' : 'assistant',
      content: message.content,
      citations: message.role === 'ASSISTANT' ? readCitations(message.citations) : null,
      createdAt: message.createdAt.toISOString(),
    })),
    // Point nextCursor at the oldest message on this page so the client can load earlier turns.
    nextCursor: hasMore ? page[0]?.id ?? null : null,
  };
}

// Safely parse stored JSON citations from PostgreSQL into typed Citation objects.
function readCitations(value: Prisma.JsonValue | null): Citation[] | null {
  const parsed = z.array(citationSchema).safeParse(value);
  return parsed.success ? parsed.data : null;
}

// Render recent chat turns concisely (truncated to 500 chars per turn) for prompt context.
export function formatHistory(messages: HistoryMessage[]): string {
  if (!messages.length) return 'No previous messages.';
  return messages
    .map((message) => `${message.role === 'USER' ? 'User' : 'Assistant'}: ${message.content.slice(0, 500)}`)
    .join('\n');
}
