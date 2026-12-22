import { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router';
import { ArrowLeft, ChevronRight, PanelLeft, PanelRight } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { BrandLogo } from '@/components/brand/BrandLogo';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { SourcesPanel } from '@/components/workspace/SourcesPanel';
import { AddSourceDialog } from '@/components/workspace/AddSourceDialog';
import { ChatPanel } from '@/components/workspace/ChatPanel';
import { SourceViewer } from '@/components/workspace/SourceViewer';
import { useNotebooks, type Citation, type SourceItem } from '@/context/NotebookContext';
import { retrieveGroundedAnswer } from '@/lib/retrieval';
import { deleteSource, getHistory, getSource, indexSource, listSources, queryNotebook, reindexSource } from '@/lib/notebook-api';
import toast from 'react-hot-toast';
import { NotFoundPage } from '@/pages/NotFoundPage';

export function NotebookDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { getNotebookById, addSource, appendMessage, setSources, setMessages } = useNotebooks();

  const notebook = id ? getNotebookById(id) : undefined;

  const [activeSourceId, setActiveSourceId] = useState<string | null>(
    notebook?.sources[0]?.id ?? null
  );
  const [highlightedPassageId, setHighlightedPassageId] = useState<string | null>(null);
  const [selectedCitation, setSelectedCitation] = useState<Citation | null>(null);
  const [query, setQuery] = useState('');
  const [isThinking, setIsThinking] = useState(false);
  const [addSourceOpen, setAddSourceOpen] = useState(false);
  const [sourcesOpen, setSourcesOpen] = useState(true);
  const [viewerOpen, setViewerOpen] = useState(false);
  const [loadedId, setLoadedId] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [historyCursor, setHistoryCursor] = useState<string | null>(null);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const isDemo = id?.startsWith('nb-') ?? false;

  useEffect(() => {
    if (!id || isDemo) return;
    let cancelled = false;
    setLoadError(null);
    setHistoryCursor(null);
    const load = async () => {
      try {
        const sources = await listSources(id);
        if (cancelled) return;
        setSources(id, sources);
        try {
          const { messages, nextCursor } = await getHistory(id);
          if (!cancelled) {
            setMessages(id, messages);
            setHistoryCursor(nextCursor);
          }
        } catch (error) {
          if (!cancelled) toast.error(error instanceof Error ? error.message : 'Could not load history');
        }
      } catch (error) {
        if (!cancelled) setLoadError(error instanceof Error ? error.message : 'Could not load notebook');
      } finally {
        if (!cancelled) setLoadedId(id);
      }
    };
    void load();
    return () => { cancelled = true; };
  }, [id, isDemo, setSources, setMessages]);

  const sources = notebook?.sources ?? [];
  const pendingIds = sources.filter((s) => s.status === 'pending' || s.status === 'processing').map((s) => s.id).join(',');
  useEffect(() => {
    if (!id || isDemo || !pendingIds) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
      const results = await Promise.allSettled(pendingIds.split(',').map(getSource));
      if (cancelled) return;
      const updates = new Map(results.flatMap((result) => result.status === 'fulfilled' ? [[result.value.id, result.value] as const] : []));
      if (updates.size) setSources(id, sources.map((source) => updates.get(source.id) ?? source));
      timer = setTimeout(poll, 2500);
    };
    timer = setTimeout(poll, 1500);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [id, isDemo, pendingIds, sources, setSources]);

  useEffect(() => {
    if (notebook) {
      setActiveSourceId(notebook.sources[0]?.id ?? null);
      setHighlightedPassageId(null);
      setSelectedCitation(null);
      setViewerOpen(false);
    }
  }, [notebook?.id]);

  const activeSources = useMemo(
    () => (notebook ? notebook.sources.filter((s) => s.enabled) : []),
    [notebook]
  );

  const selectedSource = useMemo(
    () =>
      notebook
        ? notebook.sources.find((s) => s.id === activeSourceId) || notebook.sources[0]
        : undefined,
    [notebook, activeSourceId]
  );

  if (!isDemo && loadedId !== id) return <div className="p-6 text-zinc-400">Loading notebook…</div>;
  if (loadError) return <div className="p-6 text-red-400">{loadError}</div>;
  if (!notebook) {
    return <NotFoundPage />;
  }

  const handleCiteClick = (cite: Citation) => {
    setViewerOpen(true);
    setSourcesOpen(false);
    setSelectedCitation(cite);
    setActiveSourceId(cite.sourceId);
    setHighlightedPassageId(cite.passageId);
  };

  const handleSend = async (textOverride?: string) => {
    const q = (textOverride ?? query).trim();
    if (!q || isThinking) return;

    const userMsg = {
      id: `m-${Date.now()}-u`,
      role: 'user' as const,
      text: q,
      citations: [],
    };
    appendMessage(notebook.id, userMsg);
    if (!textOverride) setQuery('');
    setIsThinking(true);

    try {
      let assistantMsg;
      if (isDemo) {
        const result = retrieveGroundedAnswer(q, activeSources);
        assistantMsg = { id: `m-${Date.now()}-a`, role: 'assistant' as const, text: result.text, citations: result.citations };
      } else {
        const result = await queryNotebook(notebook.id, q, activeSources.filter((s) => s.status === 'ready').map((s) => s.id));
        assistantMsg = result.message;
      }
      appendMessage(notebook.id, assistantMsg);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not get an answer');
    } finally {
      setIsThinking(false);
    }
  };

  const handleAddSource = async (newSrc: SourceItem) => {
    if (!isDemo) {
      const job = await indexSource(notebook.id, newSrc);
      newSrc = { ...newSrc, id: job.sourceId, status: 'pending', passages: [], sourceFile: undefined };
    }
    addSource(notebook.id, newSrc);
    setActiveSourceId(newSrc.id);
    setSelectedCitation(null);
    setHighlightedPassageId(newSrc.passages[0]?.id ?? null);
  };

  const loadOlder = async () => {
    if (!historyCursor || loadingHistory) return;
    setLoadingHistory(true);
    try {
      const page = await getHistory(notebook.id, historyCursor);
      setMessages(notebook.id, [...page.messages, ...(notebook.initialMessages ?? [])]);
      setHistoryCursor(page.nextCursor);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not load history');
    } finally { setLoadingHistory(false); }
  };

  const handleReindex = async (sourceId: string) => {
    try {
      await reindexSource(sourceId);
      setSources(notebook.id, sources.map((s) => s.id === sourceId ? { ...s, status: 'pending', error: null } : s));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not retry indexing');
    }
  };

  const handleDeleteSource = async (sourceId: string) => {
    if (!window.confirm('Delete this source and its indexed content?')) return;
    try {
      await deleteSource(sourceId);
      setSources(notebook.id, sources.filter((s) => s.id !== sourceId));
      if (activeSourceId === sourceId) {
        setActiveSourceId(null);
        setSelectedCitation(null);
        setHighlightedPassageId(null);
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not delete source');
    }
  };

  return (
    <AppShell className="flex flex-col lg:h-screen lg:overflow-hidden">
      {/* Top workspace header */}
      <header className="flex h-14 shrink-0 items-center justify-between border-b border-zinc-800 bg-zinc-950 px-4">
        <div className="flex items-center gap-3 min-w-0">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate('/notebooks')}
            className="shrink-0"
          >
            <ArrowLeft className="h-4 w-4" />
            <span className="hidden sm:inline">Notebooks</span>
          </Button>
          <ChevronRight className="h-3.5 w-3.5 text-zinc-700 shrink-0" />
          <div className="flex items-center gap-2 min-w-0">
            <BrandLogo size={18} showWordmark={false} />
            <h1 className="truncate text-sm font-semibold text-zinc-100">{notebook.title}</h1>
            <Badge
              variant="outline"
              className="hidden sm:inline-flex border-zinc-800 bg-zinc-900/70 text-zinc-300"
            >
              {notebook.category}
            </Badge>
          </div>
        </div>
        <div className="flex items-center gap-2 text-xs text-zinc-500">
          <span className="hidden md:inline">
            {activeSources.length}/{sources.length} sources active
          </span>
          <Button variant="ghost" size="icon" aria-label="Toggle sources panel" aria-pressed={sourcesOpen} onClick={() => {
            if (!sourcesOpen) setViewerOpen(false);
            setSourcesOpen(!sourcesOpen);
          }}>
            <PanelLeft className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" aria-label="Toggle source viewer" aria-pressed={viewerOpen} onClick={() => {
            if (!viewerOpen) setSourcesOpen(false);
            setViewerOpen(!viewerOpen);
          }}>
            <PanelRight className="h-4 w-4" />
          </Button>
        </div>
      </header>

      {/* 3-pane workspace */}
      <div className="flex min-h-0 flex-1 flex-col lg:flex-row lg:overflow-hidden">
        {sourcesOpen && <div className="flex min-h-0 flex-col lg:w-1/4 lg:shrink-0">
        <SourcesPanel
          sources={sources}
          activeSourceId={activeSourceId}
          onSelectSource={(srcId) => {
            setViewerOpen(true);
            setSourcesOpen(false);
            setSelectedCitation(null);
            setActiveSourceId(srcId);
            setHighlightedPassageId(null);
          }}
          onAddSourceClick={() => setAddSourceOpen(true)}
          onReindex={isDemo ? undefined : handleReindex}
          onDelete={isDemo ? undefined : handleDeleteSource}
        />
        </div>}

        <ChatPanel
          messages={notebook.initialMessages}
          starterQuestions={notebook.starterQuestions}
          query={query}
          isThinking={isThinking}
          onQueryChange={setQuery}
          onSend={handleSend}
          onCiteClick={handleCiteClick}
          onLoadOlder={historyCursor ? loadOlder : undefined}
          loadingHistory={loadingHistory}
        />

        {viewerOpen && <div className="flex min-h-0 flex-col lg:w-1/3 lg:shrink-0">
        <SourceViewer
          source={selectedSource}
          citation={selectedCitation}
          highlightedPassageId={highlightedPassageId}
          onSelectPassage={setHighlightedPassageId}
        />
        </div>}
      </div>

      <AddSourceDialog
        open={addSourceOpen}
        onOpenChange={setAddSourceOpen}
        onAddSource={handleAddSource}
      />
    </AppShell>
  );
}
