import { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router';
import toast from 'react-hot-toast';
import { BookOpen, Plus } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { Navbar } from '@/components/layout/Navbar';
import { NotebookCard } from '@/components/notebooks/NotebookCard';
import { CreateNotebookDialog } from '@/components/notebooks/CreateNotebookDialog';
import { NotebookSearch } from '@/components/notebooks/NotebookSearch';
import { Button } from '@/components/ui/button';
import { useNotebooks } from '@/context/NotebookContext';

export function NotebooksPage() {
  const navigate = useNavigate();
  const { notebooks, createNotebook, deleteNotebook, loadNotebooks } = useNotebooks();
  const [search, setSearch] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    loadNotebooks().catch((err: unknown) => {
      if (!cancelled) setError(err instanceof Error ? err.message : 'Could not load notebooks');
    }).finally(() => {
      if (!cancelled) setLoading(false);
    });
    return () => { cancelled = true; };
  }, [loadNotebooks, attempt]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return notebooks;
    return notebooks.filter(
      (nb) =>
        nb.title.toLowerCase().includes(q)
        // nb.description.toLowerCase().includes(q) ||
        // nb.category.toLowerCase().includes(q)
    );
  }, [notebooks, search]);

  const handleDelete = (id: string) => {
    deleteNotebook(id);
    toast.success('Notebook deleted');
  };

  return (
    <AppShell>
      <Navbar variant="app" onCreateNotebookClick={() => setCreateOpen(true)} />

      <main className="w-full px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-zinc-100">Notebooks</h1>
            <p className="mt-1 text-xs text-zinc-400">
              {loading ? 'Loading notebooks…' : `${notebooks.length} ${notebooks.length === 1 ? 'workspace' : 'workspaces'}`}
            </p>
          </div>
          <NotebookSearch value={search} onChange={setSearch} />
        </div>

        {loading ? (
          <p role="status" className="mt-8 text-sm text-zinc-400">Loading notebooks…</p>
        ) : error ? (
          <div role="alert" className="mt-8 space-y-3">
            <p className="text-sm text-red-400">{error}</p>
            <Button variant="outline" onClick={() => setAttempt((value) => value + 1)}>Retry</Button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="mt-12 rounded-xl border border-dashed border-zinc-800 bg-zinc-900/20 px-6 py-16 text-center">
            <BookOpen className="mx-auto h-8 w-8 text-zinc-600" />
            <h3 className="mt-3 text-sm font-medium text-zinc-200">No notebooks found</h3>
            <p className="mt-1 text-xs text-zinc-500">
              {search ? 'Try clearing your search query.' : 'Create your first notebook to begin.'}
            </p>
            <Button
              size="sm"
              className="mt-5 bg-[#FFC91F] text-[#20150c] hover:bg-[#e5b31b]"
              onClick={() => setCreateOpen(true)}
            >
              <Plus className="h-3.5 w-3.5" />
              New notebook
            </Button>
          </div>
        ) : (
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((nb) => (
              <NotebookCard
                key={nb.id}
                notebook={nb}
                onOpen={(id) => navigate(`/notebook/${id}`)}
                onDelete={handleDelete}
              />
            ))}
          </div>
        )}
      </main>

      <CreateNotebookDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        onCreate={createNotebook}
      />
    </AppShell>
  );
}
