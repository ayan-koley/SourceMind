import { Plus, FileCode2, FileText, StickyNote, Layers, Loader2, XCircle, RotateCw, Trash2, Globe, Video } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';
import type { SourceItem } from '@/context/NotebookContext';

export function SourceIcon({ type, className }: { type: string; className?: string }) {
  if (type === 'Markdown') return <FileCode2 className={className} />;
  if (type === 'PDF' || type === 'TXT') return <FileText className={className} />;
  if (type.toLowerCase() === 'youtube') return <Video className={className} />;
  if (type === 'WEB' || type === 'URL') return <Globe className={className} />;
  return <StickyNote className={className} />;
}

interface SourcesPanelProps {
  sources: SourceItem[];
  activeSourceId: string | null;
  onSelectSource: (sourceId: string) => void;
  onAddSourceClick: () => void;
  onReindex?: (sourceId: string) => void;
  onDelete?: (sourceId: string) => void;
}

export function SourcesPanel({
  sources,
  activeSourceId,
  onSelectSource,
  onAddSourceClick,
  onReindex,
  onDelete,
}: SourcesPanelProps) {
  const activeCount = sources.filter((s) => s.enabled).length;

  return (
    <aside className="flex min-h-0 flex-1 flex-col border-b border-zinc-800 bg-zinc-950 lg:border-b-0 lg:border-r lg:border-zinc-800 lg:overflow-hidden">
      <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-3">
        <div className="flex items-center gap-2">
          <Layers className="h-3.5 w-3.5 text-zinc-400" />
          <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
            Sources
          </span>
        </div>
        <Button
          size="sm"
          variant="outline"
          className="h-7 px-2.5 text-xs border-zinc-800 bg-transparent text-zinc-100 hover:bg-zinc-900 cursor-pointer"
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
                className="mt-1 text-xs text-[#79c0ff]"
                onClick={onAddSourceClick}
              >
                Paste your first note
              </Button>
            </div>
          ) : (
            sources.map((src) => {
              const isSelectedForView = src.id === activeSourceId;
              const status = src.status ?? 'ready';
              const StatusIcon = status === 'processing' ? Loader2 : status === 'failed' ? XCircle : null;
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
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <SourceIcon type={src.type} className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
                      <span className="min-w-0 flex-1 truncate text-xs font-medium text-zinc-100">
                        {src.title}
                      </span>
                      {(onReindex || onDelete) && <div className="flex shrink-0 gap-1" onClick={(event) => event.stopPropagation()}>
                        {onReindex && status === 'failed' && <Button size="icon-xs" variant="ghost" aria-label={`Retry indexing ${src.title}`} onClick={() => onReindex(src.id)}><RotateCw /></Button>}
                        {onDelete && <Button size="icon-xs" variant="ghost" aria-label={`Delete ${src.title}`} onClick={() => onDelete(src.id)}><Trash2 /></Button>}
                      </div>}
                    </div>
                    <div className="mt-1 flex items-center gap-2 text-[10px] text-zinc-500">
                      <span>{src.type}</span>
                      <span>•</span>
                      <span>{src.chunkCount ?? src.passages.length} passages</span>
                    </div>
                    <div className={cn(
                      'mt-1.5 inline-flex items-center gap-1 text-[11px] font-medium',
                      (status === 'pending' || status === 'processing') && 'text-amber-400',
                      status === 'ready' && 'text-emerald-400',
                      status === 'failed' && 'text-red-400'
                    )}>
                      {StatusIcon && <StatusIcon className={cn('h-3.5 w-3.5', status === 'processing' && 'animate-spin')} />}
                      {status === 'pending' ? 'Pending' : status === 'processing' ? 'Processing' : status === 'failed' ? 'Failed' : 'Ready'}
                    </div>
                    {src.status === 'failed' && src.error && <p className="mt-1 text-xs text-red-400">{src.error}</p>}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </ScrollArea>

      <div className="border-t border-zinc-800 px-4 py-2.5 text-[11px] text-zinc-500">
        {activeCount} of {sources.length} sources active in context
      </div>
    </aside>
  );
}
