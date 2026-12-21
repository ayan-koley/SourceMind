import React, { createContext, useContext, useState, useCallback } from 'react';
import { INITIAL_NOTEBOOKS } from '@/data/seedNotebooks';
import axios, { AxiosError } from 'axios'

export interface Passage {
  id: string;
  section: string;
  text: string;
}

export interface SourceItem {
  sourceUrl?: string;
  sourceFile?: File;
  status?: 'processing' | 'ready' | 'failed';
  id: string;
  title: string;
  type: 'Markdown' | 'PDF' | 'Note' | 'URL' | string;
  enabled: boolean;
  passages: Passage[];
}

export interface Citation {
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
  updatedAt: string;
  sources?: SourceItem[];
  starterQuestions?: string[];
  initialMessages?: ChatMessage[];
}

interface NotebookContextValue {
  notebooks: Notebook[];
  createNotebook: (data: { title: string }) => Promise<Notebook>;
  deleteNotebook: (id: string) => void;
  toggleSource: (nbId: string, srcId: string) => void;
  addSource: (nbId: string, newSrc: SourceItem) => void;
  appendMessage: (nbId: string, msg: ChatMessage) => void;
  getNotebookById: (id: string) => Notebook | undefined;
}

const NotebookContext = createContext<NotebookContextValue | undefined>(undefined);

export function NotebookProvider({ children }: { children: React.ReactNode }) {
  const [notebooks, setNotebooks] = useState<Notebook[]>(INITIAL_NOTEBOOKS);

  const createNotebook = useCallback(
    async ({ title}: { title: string }) => {
      
      try {
        const response = await axios.post(`${import.meta.env.VITE_BASE_URL}/api/notebooks`, {
          title
        });
        
        const newNb = response.data;
        
        setNotebooks((prev) => [newNb, ...prev]);
        return newNb;
      } catch (error) {
        console.error('Error creating notebook:', error);
        if (error instanceof AxiosError) {
          console.error('Axios error details:', error.response?.data);
        }
        throw error;
      }
    },
    []
  );

  const deleteNotebook = useCallback((id: string) => {
    setNotebooks((prev) => prev.filter((nb) => nb.id !== id));
  }, []);

  const toggleSource = useCallback((nbId: string, srcId: string) => {
    // setNotebooks((prev) =>
    //   prev.map((nb) =>
    //     nb.id !== nbId
    //       ? nb
    //       : {
    //           ...nb,
    //           sources: nb.sources.map((s) =>
    //             s.id === srcId ? { ...s, enabled: !s.enabled } : s
    //           ),
    //         }
    //   )
    // );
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
    // setNotebooks((prev) =>
    //   prev.map((nb) =>
    //     nb.id !== nbId
    //       ? nb
    //       : { ...nb, initialMessages: [...nb.initialMessages, msg] }
    //   )
    // );
  }, []);

  const getNotebookById = useCallback(
    (id: string) => notebooks.find((nb) => nb.id === id),
    [notebooks]
  );

  return (
    <NotebookContext.Provider
      value={{
        notebooks,
        createNotebook,
        deleteNotebook,
        toggleSource,
        addSource,
        appendMessage,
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
