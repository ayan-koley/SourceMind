import React, { createContext, useContext, useState, useCallback } from 'react';
import { INITIAL_NOTEBOOKS } from '@/data/seedNotebooks';

export interface Passage {
  id: string;
  section: string;
  text: string;
}

export interface SourceItem {
  id: string;
  title: string;
  type: 'Markdown' | 'PDF' | 'Note' | 'URL' | string;
  enabled: boolean;
  passages: Passage[];
}

export interface Citation {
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
  category: string;
  description: string;
  updatedAt: string;
  sources: SourceItem[];
  starterQuestions: string[];
  initialMessages: ChatMessage[];
}

interface NotebookContextValue {
  notebooks: Notebook[];
  createNotebook: (data: { title: string; description: string; category: string }) => Notebook;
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
    ({ title, description, category }: { title: string; description: string; category: string }) => {
      const newNb: Notebook = {
        id: `nb-${Date.now()}`,
        title,
        description,
        category,
        updatedAt: 'Just now',
        sources: [],
        starterQuestions: [],
        initialMessages: [
          {
            id: `m-${Date.now()}`,
            role: 'assistant',
            text: 'Notebook created. Click "+ Add source" to paste your first note or document.',
            citations: [],
          },
        ],
      };
      setNotebooks((prev) => [newNb, ...prev]);
      return newNb;
    },
    []
  );

  const deleteNotebook = useCallback((id: string) => {
    setNotebooks((prev) => prev.filter((nb) => nb.id !== id));
  }, []);

  const toggleSource = useCallback((nbId: string, srcId: string) => {
    setNotebooks((prev) =>
      prev.map((nb) =>
        nb.id !== nbId
          ? nb
          : {
              ...nb,
              sources: nb.sources.map((s) =>
                s.id === srcId ? { ...s, enabled: !s.enabled } : s
              ),
            }
      )
    );
  }, []);

  const addSource = useCallback((nbId: string, newSrc: SourceItem) => {
    setNotebooks((prev) =>
      prev.map((nb) =>
        nb.id !== nbId
          ? nb
          : { ...nb, updatedAt: 'Just now', sources: [...nb.sources, newSrc] }
      )
    );
  }, []);

  const appendMessage = useCallback((nbId: string, msg: ChatMessage) => {
    setNotebooks((prev) =>
      prev.map((nb) =>
        nb.id !== nbId
          ? nb
          : { ...nb, initialMessages: [...nb.initialMessages, msg] }
      )
    );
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
