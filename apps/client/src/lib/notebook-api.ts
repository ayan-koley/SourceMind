import type { ChatMessage, Notebook, SourceItem } from '@/context/NotebookContext';
import { searchResponseToMessage, type SearchResponse } from '@/lib/chat-response';

type ApiStatus = 'PENDING' | 'PROCESSING' | 'READY' | 'FAILED';
interface ApiSource {
  id: string;
  type: string;
  status: ApiStatus;
  title: string;
  url: string | null;
  error: string | null;
  chunkCount: number;
}

const baseUrl = (import.meta.env.VITE_BASE_URL || 'http://localhost:4000').replace(/\/$/, '');

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`${baseUrl}/api${path}`, { ...options, credentials: 'include' });
  const body = await response.json().catch(() => null);
  if (!response.ok) throw new Error(body?.error || `Request failed (${response.status})`);
  return body as T;
}

export function createNotebookRequest(title: string) {
  return request<{ id: string; title: string; updatedAt: string }>('/notebooks', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ title }),
  });
}

export async function listNotebooks() {
  const result = await request<Notebook[] | { notebooks: Notebook[] }>('/notebooks');
  return Array.isArray(result) ? result : result.notebooks;
}

function toSource(source: ApiSource): SourceItem {
  return {
    id: source.id, title: source.title, type: source.type,
    status: source.status.toLowerCase() as SourceItem['status'],
    sourceUrl: source.url ?? undefined, error: source.error, chunkCount: source.chunkCount,
    enabled: true, passages: [],
  };
}

export async function listSources(notebookId: string) {
  const result = await request<{ sources: ApiSource[] }>(`/notebooks/${encodeURIComponent(notebookId)}/sources`);
  return result.sources.map(toSource);
}

export async function getSource(sourceId: string) {
  return toSource(await request<ApiSource>(`/index/${encodeURIComponent(sourceId)}`));
}

export function reindexSource(sourceId: string) {
  return request<{ sourceId: string; status: ApiStatus; jobId: string }>(`/index/${encodeURIComponent(sourceId)}/reindex`, { method: 'POST' });
}

export function deleteSource(sourceId: string) {
  return request<null>(`/index/${encodeURIComponent(sourceId)}`, { method: 'DELETE' });
}

export async function indexSource(notebookId: string, draft: SourceItem) {
  const title = draft.title.trim();
  let endpoint: string;
  let body: BodyInit;
  const headers: Record<string, string> = {};
  if (draft.sourceFile) {
    endpoint = /\.pdf$/i.test(draft.sourceFile.name) ? 'pdf' : 'txt';
    const form = new FormData();
    form.append('notebookId', notebookId);
    if (title) form.append('title', title);
    form.append('file', draft.sourceFile);
    body = form;
  } else {
    endpoint = draft.type === 'YouTube' ? 'youtube' : draft.type === 'URL' ? 'web' : 'text';
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify({ notebookId, ...(title ? { title } : {}),
      ...(endpoint === 'text' ? { text: draft.passages.map((p) => p.text).join('\n\n') } : { url: draft.sourceUrl }) });
  }
  return request<{ sourceId: string; status: ApiStatus; jobId: string }>(`/index/${endpoint}`, { method: 'POST', headers, body });
}

export async function queryNotebook(notebookId: string, query: string, sourceIds: string[]) {
  const response = await request<SearchResponse>('/query', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ notebookId, query, ...(sourceIds.length && sourceIds.length <= 50 ? { sourceIds } : {}), stream: false }),
  });
  return { message: searchResponseToMessage(response), userMessageId: response.userMessageId };
}

interface HistoryMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  citations: SearchResponse['citations'] | null;
}

export async function getHistory(notebookId: string, cursor?: string) {
  const params = new URLSearchParams({ limit: '50', ...(cursor ? { cursor } : {}) });
  const result = await request<{ messages: HistoryMessage[]; nextCursor: string | null }>(
    `/query/${encodeURIComponent(notebookId)}/messages?${params}`,
  );
  const messages: ChatMessage[] = result.messages.map((item) => item.role === 'user'
    ? { id: item.id, role: 'user', text: item.content, citations: [] }
    : searchResponseToMessage({ messageId: item.id, answer: item.content, citations: item.citations ?? [], insufficientEvidence: false }));
  return { messages, nextCursor: result.nextCursor };
}
