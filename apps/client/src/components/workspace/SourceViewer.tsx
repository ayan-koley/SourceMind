import { useEffect, useRef } from 'react';
import { Highlighter } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { SourceIcon } from '@/components/workspace/SourcesPanel';
import { YouTubeClip } from '@/components/workspace/YouTubeClip';
import { cn } from '@/lib/utils';
import type { Citation, SourceItem } from '@/context/NotebookContext';

interface SourceViewerProps {
  source: SourceItem | undefined;
  citation?: Citation | null;
  highlightedPassageId: string | null;
  onSelectPassage: (passageId: string) => void;
}

export function SourceViewer({
  source,
  citation,
  highlightedPassageId,
  onSelectPassage,
}: SourceViewerProps) {
  const passageRefs = useRef<Record<string, HTMLDivElement | null>>({});

  useEffect(() => {
    if (highlightedPassageId && passageRefs.current[highlightedPassageId]) {
      passageRefs.current[highlightedPassageId]?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    }
  }, [highlightedPassageId, source?.id]);

  return (
    <aside className="flex min-h-0 flex-1 flex-col border-t border-zinc-800 bg-zinc-950 lg:border-t-0 lg:border-l lg:overflow-hidden">
      <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-3">
        <div className="flex items-center gap-2">
          <Highlighter className="h-3.5 w-3.5 text-[#79c0ff]" />
          <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
            Source Viewer
          </span>
        </div>
        {(citation?.sourceType || source?.type) && (
          <Badge variant="outline" className="border-zinc-800 bg-zinc-900/70 text-zinc-300">
            {citation?.sourceType || source?.type}
          </Badge>
        )}
      </div>

      <ScrollArea className="flex-1">
        <div className="p-4">
          {citation?.snippet ? (
            <div>
              <div className="mb-4 border-b border-zinc-800 pb-3">
                <h2 className="text-sm font-semibold text-zinc-100">{citation.sourceTitle}</h2>
                <p className="mt-1 text-xs text-zinc-400">{citation.section} · Citation [{citation.num}]</p>
              </div>
              {citation.sourceType?.toLowerCase() === 'youtube' && (
                <YouTubeClip key={citation.passageId} citation={citation} />
              )}
              <div className="rounded-lg border border-[#FFC91F]/50 bg-[#FFC91F]/5 p-4">
                <p className="mb-2 text-xs font-medium text-[#FFC91F]">Cited passage</p>
                <p className="whitespace-pre-wrap text-sm leading-relaxed text-zinc-200">{citation.snippet}</p>
              </div>
            </div>
          ) : !source ? (
            <div className="rounded-lg border border-dashed border-zinc-800 p-6 text-center text-xs text-zinc-500">
              Select a source from the left pane or click a citation [n] to inspect the exact passage.
            </div>
          ) : (
            <div>
              <div className="mb-4 border-b border-zinc-800 pb-3">
                <div className="flex items-center gap-2">
                  <SourceIcon type={source.type} className="h-4 w-4 text-zinc-400" />
                  <h2 className="text-sm font-semibold text-zinc-100">{source.title}</h2>
                </div>
                <p className="mt-1 text-[11px] text-zinc-500">
                  {source.chunkCount ?? source.passages.length} indexed passages
                </p>
                {source.status && <p className="mt-1 text-xs text-zinc-400">Status: {source.status}</p>}
                {source.error && <p className="mt-1 text-xs text-red-400">{source.error}</p>}
                {source.sourceUrl && <p className="mt-1 break-all text-xs text-zinc-400">{source.sourceUrl}</p>}
              </div>

              <div className="space-y-3">
                {source.passages.length === 0 && <p className="text-xs text-zinc-500">
                  {source.status === 'ready' ? 'Select a citation in chat to view its passage.' : 'Passages will be available after indexing.'}
                </p>}
                {source.passages.map((p) => {
                  const isHighlighted = p.id === highlightedPassageId;
                  return (
                    <div
                      key={p.id}
                      ref={(el) => {
                        passageRefs.current[p.id] = el;
                      }}
                      onClick={() => onSelectPassage(p.id)}
                      className={cn(
                        'rounded-lg border p-3.5 transition-all duration-300 cursor-pointer',
                        isHighlighted
                          ? 'border-[#1f6feb]/60 bg-[#FFC91F]/10 shadow-[0_0_0_1px_rgba(31,111,235,0.2)]'
                          : 'border-zinc-800/70 bg-zinc-900/30 hover:border-zinc-700'
                      )}
                    >
                      <div className="mb-1.5 flex items-center justify-between">
                        <span className="font-mono text-[11px] font-medium text-zinc-400">
                          {p.section}
                        </span>
                        {isHighlighted && (
                          <Badge className="border border-[#1f6feb]/30 bg-[#FFC91F]/10 text-[#79c0ff]">
                            Cited passage
                          </Badge>
                        )}
                      </div>
                      <p className="text-xs leading-relaxed text-zinc-200">{p.text}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </ScrollArea>
    </aside>
  );
}
