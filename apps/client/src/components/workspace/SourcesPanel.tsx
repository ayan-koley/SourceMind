import { Plus, FileCode2, FileText, StickyNote, Layers } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';
import type { SourceItem } from '@/context/NotebookContext';

export function SourceIcon({ type, className }: { type: string; className?: string }) {
  if (type === 'Markdown') return <FileCode2 className={className} />;
  if (type === 'PDF') return <FileText className={className} />;
  return <StickyNote className={className} />;
}

interface SourcesPanelProps {
  sources: SourceItem[];
  activeSourceId: string | null;
  onSelectSource: (sourceId: string) => void;
  onToggleSource: (sourceId: string) => void;
  onAddSourceClick: () => void;
}

export function SourcesPanel({
  sources,
  activeSourceId,
  onSelectSource,
  onToggleSource,
  onAddSourceClick,
}: SourcesPanelProps) {
  const activeCount = sources.filter((s) => s.enabled).length;

  return (
    <aside className="flex flex-col border-b border-zinc-900 bg-zinc-950 lg:col-span-3 lg:border-b-0 lg:border-r lg:border-zinc-900 lg:overflow-hidden">
      <div className="flex items-center justify-between border-b border-zinc-900 px-4 py-3">
        <div className="flex items-center gap-2">
          <Layers className="h-3.5 w-3.5 text-zinc-400" />
          <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
            Sources
          </span>
        </div>
        <Button
          size="sm"
          variant="outline"
          className="h-7 px-2.5 text-xs border-zinc-800 bg-transparent text-zinc-100 hover:bg-zinc-900"
          onClick={onAddSourceClick}
        >
          <Plus className="h-3.5 w-3.5" />
          Add source
        </Button>
      </div>

      <ScrollArea className="flex-1">
        <div className="p-3 space-y-1.5">
          {sources.length === 0 ? (
            <div className="rounded-lg border border-dashed border-zinc-800 p-4 text-center">
              <p className="text-xs text-zinc-400">No sources yet.</p>
              <Button
                size="sm"
                variant="link"
                className="mt-1 text-xs text-[#FF6B85]"
                onClick={onAddSourceClick}
              >
                Paste your first note
              </Button>
            </div>
          ) : (
            sources.map((src) => {
              const isSelectedForView = src.id === activeSourceId;
              return (
                <div
                  key={src.id}
                  onClick={() => onSelectSource(src.id)}
                  className={cn(
                    'group flex items-start gap-2.5 rounded-lg border px-3 py-2.5 cursor-pointer transition-colors',
                    isSelectedForView
                      ? 'border-zinc-700 bg-zinc-900/90'
                      : 'border-transparent bg-zinc-900/30 hover:border-zinc-800 hover:bg-zinc-900/60'
                  )}
                >
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="pt-0.5"
                  >
                    <Checkbox
                      checked={src.enabled}
                      onCheckedChange={() => onToggleSource(src.id)}
                      aria-label={`Include ${src.title} in context`}
                      className="border-zinc-700 data-checked:border-[#FF385C] data-checked:bg-[#FF385C]"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <SourceIcon type={src.type} className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
                      <span className="truncate text-xs font-medium text-zinc-100">
                        {src.title}
                      </span>
                    </div>
                    <div className="mt-1 flex items-center gap-2 text-[10px] text-zinc-500">
                      <span>{src.type}</span>
                      <span>•</span>
                      <span>{src.passages.length} passages</span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </ScrollArea>

      <div className="border-t border-zinc-900 px-4 py-2.5 text-[11px] text-zinc-500">
        {activeCount} of {sources.length} sources active in context
      </div>
    </aside>
  );
}
