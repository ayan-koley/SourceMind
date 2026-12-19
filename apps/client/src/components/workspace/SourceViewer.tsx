import { useEffect, useRef } from 'react';
import { Highlighter } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { SourceIcon } from '@/components/workspace/SourcesPanel';
import { cn } from '@/lib/utils';
import type { SourceItem } from '@/context/NotebookContext';

interface SourceViewerProps {
  source: SourceItem | undefined;
  highlightedPassageId: string | null;
  onSelectPassage: (passageId: string) => void;
}

export function SourceViewer({
  source,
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
    <aside className="flex flex-col bg-zinc-950 lg:col-span-4 lg:overflow-hidden">
      <div className="flex items-center justify-between border-b border-zinc-900 px-4 py-3">
        <div className="flex items-center gap-2">
          <Highlighter className="h-3.5 w-3.5 text-[#FF6B85]" />
          <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
            Source Viewer
          </span>
        </div>
        {source && (
          <Badge variant="outline" className="border-zinc-800 bg-zinc-900/70 text-zinc-300">
            {source.type}
          </Badge>
        )}
      </div>

      <ScrollArea className="flex-1">
        <div className="p-4">
          {!source ? (
            <div className="rounded-lg border border-dashed border-zinc-800 p-6 text-center text-xs text-zinc-500">
              Select a source from the left pane or click a citation [n] to inspect the exact passage.
            </div>
          ) : (
            <div>
              <div className="mb-4 border-b border-zinc-900 pb-3">
                <div className="flex items-center gap-2">
                  <SourceIcon type={source.type} className="h-4 w-4 text-zinc-400" />
                  <h2 className="text-sm font-semibold text-zinc-100">{source.title}</h2>
                </div>
                <p className="mt-1 text-[11px] text-zinc-500">
                  {source.passages.length} indexed passages
                </p>
              </div>

              <div className="space-y-3">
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
                          ? 'border-[#FF385C]/60 bg-[#FF385C]/10 shadow-[0_0_0_1px_rgba(255,56,92,0.2)]'
                          : 'border-zinc-800/70 bg-zinc-900/30 hover:border-zinc-700'
                      )}
                    >
                      <div className="mb-1.5 flex items-center justify-between">
                        <span className="font-mono text-[11px] font-medium text-zinc-400">
                          {p.section}
                        </span>
                        {isHighlighted && (
                          <Badge className="border border-[#FF385C]/30 bg-[#FF385C]/10 text-[#FF6B85]">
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
