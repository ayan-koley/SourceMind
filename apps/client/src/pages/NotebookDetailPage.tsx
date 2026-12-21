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
import { NotFoundPage } from '@/pages/NotFoundPage';

export function NotebookDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { getNotebookById, addSource, appendMessage } = useNotebooks();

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
  const [viewerOpen, setViewerOpen] = useState(true);

  useEffect(() => {
    if (notebook) {
      setActiveSourceId(notebook.sources[0]?.id ?? null);
      setHighlightedPassageId(null);
      setSelectedCitation(null);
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

  if (!notebook) {
    return <NotFoundPage />;
  }

  const handleCiteClick = (cite: Citation) => {
    setViewerOpen(true);
    setSelectedCitation(cite);
    setActiveSourceId(cite.sourceId);
    setHighlightedPassageId(cite.passageId);
  };

  const handleSend = (textOverride?: string) => {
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

    setTimeout(() => {
      const result = retrieveGroundedAnswer(q, activeSources);
      const assistantMsg = {
        id: `m-${Date.now()}-a`,
        role: 'assistant' as const,
        text: result.text,
        citations: result.citations,
      };
      appendMessage(notebook.id, assistantMsg);
      setIsThinking(false);

      if (result.citations.length > 0) {
        setActiveSourceId(result.citations[0].sourceId);
        setHighlightedPassageId(result.citations[0].passageId);
      }
    }, 320);
  };

  const handleAddSource = (newSrc: SourceItem) => {
    addSource(notebook.id, newSrc);
    setActiveSourceId(newSrc.id);
    setHighlightedPassageId(newSrc.passages[0]?.id ?? null);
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
            {activeSources.length}/{notebook.sources.length} sources active
          </span>
          <Button variant="ghost" size="icon" aria-label="Toggle sources panel" aria-pressed={sourcesOpen} onClick={() => setSourcesOpen(!sourcesOpen)}>
            <PanelLeft className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" aria-label="Toggle source viewer" aria-pressed={viewerOpen} onClick={() => setViewerOpen(!viewerOpen)}>
            <PanelRight className="h-4 w-4" />
          </Button>
        </div>
      </header>

      {/* 3-pane workspace */}
      <div className="flex min-h-0 flex-1 flex-col lg:flex-row lg:overflow-hidden">
        {sourcesOpen && <div className="flex min-h-0 flex-col lg:w-1/4 lg:shrink-0">
        <SourcesPanel
          sources={notebook.sources}
          activeSourceId={activeSourceId}
          onSelectSource={(srcId) => {
            setViewerOpen(true);
            setSelectedCitation(null);
            setActiveSourceId(srcId);
            setHighlightedPassageId(null);
          }}
          onAddSourceClick={() => setAddSourceOpen(true)}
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
