import React, { createContext, useContext, useState, useCallback } from 'react';
import { INITIAL_NOTEBOOKS } from '@/data/seedNotebooks';
import { createNotebookRequest, listNotebooks } from '@/lib/notebook-api';

export interface Passage {
  id: string;
  section: string;
  text: string;
}

export interface SourceItem {
  sourceUrl?: string;
  sourceFile?: File;
  status?: 'pending' | 'processing' | 'ready' | 'failed';
  error?: string | null;
  chunkCount?: number;
  id: string;
  title: string;
  type: 'Markdown' | 'PDF' | 'Note' | 'URL' | string;
  enabled: boolean;
  passages: Passage[];
}

export interface Citation {
  startTime?: string;
  endTime?: string;
  startTimeSeconds?: number;
  endTimeSeconds?: number;
  snippet?: string;
  pageNumber?: number;
  url?: string | null;
  sourceType?: string;
  num: number;
  sourceId: string;
  sourceTitle: string;
  passageId: string;
  section: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  citations: Citation[];
}

export interface Notebook {
  id: string;
  title: string;
  category?: string;
  description?: string;
  updatedAt: string;
  sources?: SourceItem[];
  starterQuestions?: string[];
  initialMessages?: ChatMessage[];
}

interface NotebookContextValue {
  notebooks: Notebook[];
  loadNotebooks: () => Promise<void>;
  createNotebook: (data: { title: string }) => Promise<Notebook>;
  deleteNotebook: (id: string) => void;
  toggleSource: (nbId: string, srcId: string) => void;
  addSource: (nbId: string, newSrc: SourceItem) => void;
  appendMessage: (nbId: string, msg: ChatMessage) => void;
  setSources: (nbId: string, sources: SourceItem[]) => void;
  setMessages: (nbId: string, messages: ChatMessage[]) => void;
  getNotebookById: (id: string) => Notebook | undefined;
}

const NotebookContext = createContext<NotebookContextValue | undefined>(undefined);

export function NotebookProvider({ children }: { children: React.ReactNode }) {
  const [notebooks, setNotebooks] = useState<Notebook[]>(INITIAL_NOTEBOOKS);

  const loadNotebooks = useCallback(async () => {
    const result = await listNotebooks();
    setNotebooks((prev) => result.map((notebook) => {
      const existing = prev.find((item) => item.id === notebook.id);
      return {
        ...existing, ...notebook,
        sources: notebook.sources ?? existing?.sources ?? [],
        initialMessages: existing?.initialMessages ?? [],
        starterQuestions: existing?.starterQuestions ?? [],
      };
    }));
  }, []);

  const createNotebook = useCallback(
    async ({ title}: { title: string }) => {
      
      try {
        const response = await createNotebookRequest(title);
        const newNb: Notebook = { ...response, sources: [], initialMessages: [], starterQuestions: [] };
        
        setNotebooks((prev) => [newNb, ...prev]);
        return newNb;
      } catch (error) {
        console.error('Error creating notebook:', error);
        throw error;
      }
    },
    []
  );

  const deleteNotebook = useCallback((id: string) => {
    setNotebooks((prev) => prev.filter((nb) => nb.id !== id));
  }, []);

  const toggleSource = useCallback((nbId: string, srcId: string) => {
    setNotebooks((prev) => prev.map((nb) => nb.id === nbId
      ? { ...nb, sources: (nb.sources ?? []).map((s) => s.id === srcId ? { ...s, enabled: !s.enabled } : s) } : nb));
  }, []);

  const addSource = useCallback((nbId: string, newSrc: SourceItem) => {
    setNotebooks((prev) => prev.map((nb) =>
      nb.id !== nbId ? nb : {
        ...nb,
        updatedAt: 'Just now',
        sources: [...(nb.sources ?? []), newSrc],
      }
    ));
  }, []);

  const appendMessage = useCallback((nbId: string, msg: ChatMessage) => {
    setNotebooks((prev) => prev.map((nb) => nb.id === nbId
      ? { ...nb, initialMessages: [...(nb.initialMessages ?? []), msg] } : nb));
  }, []);

  const setSources = useCallback((nbId: string, sources: SourceItem[]) => {
    setNotebooks((prev) => prev.some((nb) => nb.id === nbId)
      ? prev.map((nb) => nb.id === nbId ? { ...nb, sources } : nb)
      : [...prev, { id: nbId, title: 'Notebook', updatedAt: new Date().toISOString(), sources, initialMessages: [], starterQuestions: [] }]);
  }, []);

  const setMessages = useCallback((nbId: string, messages: ChatMessage[]) => {
    setNotebooks((prev) => prev.map((nb) => nb.id === nbId ? { ...nb, initialMessages: messages } : nb));
  }, []);

  const getNotebookById = useCallback(
    (id: string) => notebooks.find((nb) => nb.id === id),
    [notebooks]
  );

  return (
    <NotebookContext.Provider
      value={{
        notebooks,
        loadNotebooks,
        createNotebook,
        deleteNotebook,
        toggleSource,
        addSource,
        appendMessage,
        setSources,
        setMessages,
        getNotebookById,
      }}
    >
      {children}
    </NotebookContext.Provider>
  );
}

export function useNotebooks() {
  const ctx = useContext(NotebookContext);
  if (!ctx) {
    throw new Error('useNotebooks must be used within a NotebookProvider');
  }
  return ctx;
}
