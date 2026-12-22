import { ArrowRight, FileText, Trash2 } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import type { Notebook } from '@/context/NotebookContext';

interface NotebookCardProps {
  notebook: Notebook;
  onOpen: (id: string) => void;
  onDelete: (id: string) => void;
}

function formatUpdatedAt(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat(undefined, {
    month: 'short', day: 'numeric', year: 'numeric',
    hour: 'numeric', minute: '2-digit',
  }).format(date);
}

export function NotebookCard({ notebook, onOpen, onDelete }: NotebookCardProps) {
  return (
    <Card
      onClick={() => onOpen(notebook.id)}
      className="group relative flex flex-col justify-between border-zinc-800/80 bg-zinc-900/40 p-5 transition-colors hover:border-zinc-700 hover:bg-zinc-900/70 cursor-pointer"
    >
      <div>
        <div className="flex items-center justify-between gap-2">
          <h3 className="min-w-0 text-[15px] font-semibold tracking-tight text-zinc-100 group-hover:text-white">
            {notebook.title}
          </h3>
          <button
            type="button"
            aria-label={`Delete ${notebook.title}`}
            onClick={(e) => {
              e.stopPropagation();
              onDelete(notebook.id);
            }}
            className="shrink-0 rounded p-1 text-zinc-500 opacity-0 transition-opacity hover:bg-zinc-800 hover:text-red-400 focus-visible:opacity-100 group-hover:opacity-100"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
        {/* <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-zinc-400">
          {notebook.description}
        </p> */}
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-zinc-800/70 pt-3 text-[11px] text-zinc-500">
        <span className="inline-flex items-center gap-1.5">
          <FileText className="h-3.5 w-3.5 text-zinc-500" />
          {notebook.sources?.length} {notebook.sources?.length === 1 ? 'source' : 'sources'}
        </span>
        <span className="inline-flex items-center gap-1 text-zinc-400 group-hover:text-zinc-200">
          {formatUpdatedAt(notebook.updatedAt)}
          <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
        </span>
      </div>
    </Card>
  );
}
