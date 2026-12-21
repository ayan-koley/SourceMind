import type { ChatMessage, Citation } from '@/context/NotebookContext';

export interface SearchResponse {
  answer: string;
  citations: {
    marker: number;
    sourceId: string;
    title: string;
    url: string | null;
    sourceType: string;
    chunkIndex: number;
    snippet: string;
    location?: { pageNumber?: number };
  }[];
  messageId: string;
  insufficientEvidence: boolean;
}

export function searchResponseToMessage(response: SearchResponse): ChatMessage {
  const citations: Citation[] = response.citations.map((item) => ({
    num: item.marker,
    sourceId: item.sourceId,
    sourceTitle: item.title,
    passageId: `${item.sourceId}-chunk-${item.chunkIndex}`,
    section: item.location?.pageNumber ? `Page ${item.location.pageNumber}` : `Chunk ${item.chunkIndex}`,
    pageNumber: item.location?.pageNumber,
    snippet: item.snippet,
    url: item.url,
    sourceType: item.sourceType,
  }));
  return { id: response.messageId, role: 'assistant', text: response.answer, citations };
}
