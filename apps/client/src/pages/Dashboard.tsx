import {
  useEffect,
  useMemo,
  useState,
  type CSSProperties,
  type FormEvent,
} from "react";
import {
  ArrowUpRight,
  BookOpen,
  Clock3,
  FileText,
  Globe2,
  LayoutGrid,
  List,
  Plus,
  Search,
  Sparkles,
  Video,
} from "lucide-react";

import { AppSidebar } from "@/components/AppSidebar";
import { NotebookCard } from "@/components/NotebookCard";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import {
  notebooks as starterNotebooks,
  type Notebook,
  type NotebookSource,
  type NotebookView,
} from "@/data/mockData";

const sourceIcons = {
  PDF: FileText,
  "Web page": Globe2,
  Video,
};

interface DashboardProps {
  onOpenNotebook?: (notebookId: string) => void;
}

export function Dashboard({ onOpenNotebook }: DashboardProps) {
  const [notebooks, setNotebooks] = useState<Notebook[]>(() => {
    try {
      const saved = localStorage.getItem("sourcemind_notebooks");
      const parsed = saved ? JSON.parse(saved) : null;
      if (Array.isArray(parsed)) return parsed;
    } catch {
      // Fall back to starter notebooks.
    }
    return starterNotebooks;
  });
  const [activeView, setActiveView] = useState<NotebookView>("all");
  const [search, setSearch] = useState("");
  const [question, setQuestion] = useState("");
  const [questionNotice, setQuestionNotice] = useState("");
  const [newNotebookOpen, setNewNotebookOpen] = useState(false);
  const [newNotebookTitle, setNewNotebookTitle] = useState("");
  const [selectedNotebookId, setSelectedNotebookId] = useState<string | null>(
    null,
  );
  const [layout, setLayout] = useState<"grid" | "list">("grid");

  useEffect(() => {
    localStorage.setItem("sourcemind_notebooks", JSON.stringify(notebooks));
  }, [notebooks]);

  const selectedNotebook =
    notebooks.find((notebook) => notebook.id === selectedNotebookId) ?? null;
  const sourceTotal = notebooks.reduce(
    (total, notebook) => total + notebook.sourceCount,
    0,
  );
  const visibleNotebooks = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return notebooks.filter((notebook) => {
      const matchesView =
        activeView === "all" ||
        (activeView === "recent" &&
          notebook.updatedAt !== "Edited 1 week ago") ||
        (activeView === "favorites" && notebook.favorite) ||
        (activeView === "shared" && notebook.shared);

      const searchableContent = [
        notebook.title,
        notebook.description,
        notebook.category,
        ...notebook.sources.map((source) => source.title),
      ]
        .join(" ")
        .toLowerCase();

      return matchesView && searchableContent.includes(normalizedSearch);
    });
  }, [activeView, notebooks, search]);

  const createNotebook = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const title = newNotebookTitle.trim();
    if (!title) return;

    const accents: Notebook["accent"][] = ["blue", "green", "violet", "amber"];
    const notebook: Notebook = {
      id: `notebook-${Date.now()}`,
      title,
      description: "A new space for your sources, notes, and questions.",
      category: "New notebook",
      updatedAt: "Edited just now",
      sourceCount: 0,
      favorite: false,
      shared: false,
      accent: accents[notebooks.length % accents.length],
      sources: [],
    };

    setNotebooks((current) => [notebook, ...current]);
    setActiveView("all");
    setSearch("");
    setNewNotebookTitle("");
    setNewNotebookOpen(false);
    setSelectedNotebookId(notebook.id);
    onOpenNotebook?.(notebook.id);
  };

  const toggleFavorite = (notebookId: string) => {
    setNotebooks((current) =>
      current.map((notebook) =>
        notebook.id === notebookId
          ? { ...notebook, favorite: !notebook.favorite }
          : notebook,
      ),
    );
  };

  const addSource = (notebookId: string, title: string) => {
    const source: NotebookSource = {
      id: `source-${Date.now()}`,
      title,
      kind: "Web page",
    };

    setNotebooks((current) =>
      current.map((notebook) =>
        notebook.id === notebookId
          ? {
              ...notebook,
              sources: [source, ...notebook.sources],
              sourceCount: notebook.sourceCount + 1,
              updatedAt: "Edited just now",
            }
          : notebook,
      ),
    );
  };

  const askLibrary = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!question.trim()) return;
    setQuestionNotice(
      "Your question is ready. Connect the answer service to search your sources and return cited results.",
    );
  };

  const updateView = (view: NotebookView) => {
    setActiveView(view);
    setSearch("");
  };

  return (
    <SidebarProvider
      style={
        {
          "--sidebar-width": "260px",
          "--sidebar-width-mobile": "290px",
        } as CSSProperties
      }
      className="min-h-svh"
    >
      
      <SidebarInset className="min-w-0 bg-[#F4F6F5]">
        <header className="sticky top-0 z-20 flex h-[68px] shrink-0 items-center justify-between border-b border-[#E6E9E7] bg-[#F8F9F8]/95 px-4 backdrop-blur md:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <img src="./src/assets/logo.png" alt="SourceMind Logo" className="w-50" />
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <label className="relative hidden w-[min(34vw,280px)] sm:block">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#929995]" />
              <Input
                aria-label="Search notebooks and sources"
                placeholder="Search notebooks"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                className="h-9 border-[#E4E8E5] bg-white pl-9 text-sm shadow-none placeholder:text-[#9AA09C]"
              />
            </label>
            <div
              className="flex size-8 items-center justify-center rounded-full bg-[#E8E2D2] text-[11px] font-semibold text-[#5D4C28]"
              aria-label="Ayan Koley"
            >
              AK
            </div>
          </div>
        </header>

        <div className="mx-auto w-full max-w-[1480px] flex-1 px-4 pb-12 pt-8 sm:px-7 lg:px-10 lg:pt-10">
          <div className="grid items-start gap-10 ">
            <section aria-labelledby="notebooks-heading">
              <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h2
                      id="notebooks-heading"
                      className="text-xl font-semibold tracking-tight text-[#2D3430]"
                    >
                      {activeView === "all"
                        ? "Your notebooks"
                        : viewTitle(activeView)}
                    </h2>
                    <span className="rounded-full bg-[#E9ECEA] px-2 py-0.5 text-xs font-medium text-[#727A75]">
                      {visibleNotebooks.length}
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm text-[#818984]">
                    Your research, gathered by question.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <div className="hidden rounded-lg border border-[#E1E5E2] bg-white p-0.5 sm:flex">
                    <Button
                      type="button"
                      size="icon-sm"
                      variant={layout === "grid" ? "secondary" : "ghost"}
                      aria-label="Grid view"
                      aria-pressed={layout === "grid"}
                      onClick={() => setLayout("grid")}
                    >
                      <LayoutGrid className="size-4" />
                    </Button>
                    <Button
                      type="button"
                      size="icon-sm"
                      variant={layout === "list" ? "secondary" : "ghost"}
                      aria-label="List view"
                      aria-pressed={layout === "list"}
                      onClick={() => setLayout("list")}
                    >
                      <List className="size-4" />
                    </Button>
                  </div>
                  <Button
                    type="button"
                    onClick={() => setNewNotebookOpen(true)}
                    className="h-9 gap-2 bg-[#303733] px-3.5 text-white hover:bg-[#424A45]"
                  >
                    <Plus className="size-4" />
                    <span className="hidden sm:inline">New notebook</span>
                    <span className="sm:hidden">New</span>
                  </Button>
                </div>
              </div>

              {visibleNotebooks.length > 0 ? (
                <div
                  className={
                    layout === "grid"
                      ? "grid gap-4 sm:grid-cols-2"
                      : "flex flex-col gap-3"
                  }
                >
                  {visibleNotebooks.map((notebook) => (
                    <NotebookCard
                      key={notebook.id}
                      notebook={notebook}
                      layout={layout}
                      onOpen={() =>
                        onOpenNotebook
                          ? onOpenNotebook(notebook.id)
                          : setSelectedNotebookId(notebook.id)
                      }
                    />
                  ))}
                </div>
              ) : (
                <Card className="rounded-2xl border-dashed border-[#D9DFDB] bg-white/70 shadow-none">
                  <CardContent className="flex min-h-[240px] flex-col items-center justify-center p-8 text-center">
                    <div className="mb-4 flex size-11 items-center justify-center rounded-2xl bg-[#E9ECEA] text-[#66716B]">
                      {search ? (
                        <Search className="size-5" />
                      ) : (
                        <BookOpen className="size-5" />
                      )}
                    </div>
                    <h3 className="font-semibold text-[#303733]">
                      {search ? "No notebooks found" : "Nothing here yet"}
                    </h3>
                    <p className="mt-1.5 max-w-sm text-sm leading-6 text-[#7B837E]">
                      {search
                        ? "Try a different title, topic, or source name."
                        : "Create a notebook to collect sources and start exploring a question."}
                    </p>
                    {!search && (
                      <Button
                        onClick={() => setNewNotebookOpen(true)}
                        className="mt-5 gap-2"
                      >
                        <Plus className="size-4" />
                        Create a notebook
                      </Button>
                    )}
                  </CardContent>
                </Card>
              )}
            </section>
          </div>
        </div>
      </SidebarInset>

      <Dialog open={newNotebookOpen} onOpenChange={setNewNotebookOpen}>
        <DialogContent className="sm:max-w-[440px]">
          <DialogHeader>
            <DialogTitle>Start a notebook</DialogTitle>
            <DialogDescription>
              Give this collection a question or subject to explore.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={createNotebook} className="space-y-4">
            <label className="block space-y-2 text-sm font-medium text-[#424A45]">
              Notebook name
              <Input
                autoFocus
                value={newNotebookTitle}
                onChange={(event) => setNewNotebookTitle(event.target.value)}
                placeholder="e.g. The future of public libraries"
                maxLength={80}
              />
            </label>
            <DialogFooter className="gap-2 border-0 bg-transparent p-0 sm:justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={() => setNewNotebookOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={!newNotebookTitle.trim()}>
                Create notebook
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <NotebookDetailDialog
        notebook={selectedNotebook}
        onClose={() => setSelectedNotebookId(null)}
        onAddSource={addSource}
      />
    </SidebarProvider>
  );
}

function viewTitle(view: NotebookView) {
  const titles: Record<NotebookView, string> = {
    all: "All notebooks",
    recent: "Recent",
    favorites: "Favorites",
    shared: "Shared with me",
  };
  return titles[view];
}

interface NotebookDetailDialogProps {
  notebook: Notebook | null;
  onClose: () => void;
  onAddSource: (notebookId: string, title: string) => void;
}

function NotebookDetailDialog({
  notebook,
  onClose,
  onAddSource,
}: NotebookDetailDialogProps) {
  const [sourceTitle, setSourceTitle] = useState("");
  const [detailQuestion, setDetailQuestion] = useState("");
  const [questionSubmitted, setQuestionSubmitted] = useState(false);

  const submitSource = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!notebook || !sourceTitle.trim()) return;
    onAddSource(notebook.id, sourceTitle.trim());
    setSourceTitle("");
  };

  const submitDetailQuestion = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (detailQuestion.trim()) setQuestionSubmitted(true);
  };

  return (
    <Dialog
      open={notebook !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      {notebook && (
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[620px]">
          <DialogHeader className="pr-7">
            <div className="mb-1 flex items-center gap-2">
              <span className="rounded-full bg-[#EEF1EF] px-2.5 py-1 text-xs font-medium text-[#69736D]">
                {notebook.category}
              </span>
              {notebook.shared && (
                <span className="text-xs text-[#818984]">Shared notebook</span>
              )}
            </div>
            <DialogTitle className="text-xl">{notebook.title}</DialogTitle>
            <DialogDescription className="leading-6">
              {notebook.description}
            </DialogDescription>
          </DialogHeader>

          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#343B37]">
                Sources{" "}
                <span className="font-normal text-[#8A928D]">
                  ({notebook.sourceCount})
                </span>
              </h3>
              <span className="text-xs text-[#929A95]">
                {notebook.updatedAt}
              </span>
            </div>
            {notebook.sources.length > 0 ? (
              <ul className="divide-y divide-[#ECEFEC] rounded-xl border border-[#E6EAE7]">
                {notebook.sources.map((source) => {
                  const SourceIcon = sourceIcons[source.kind];
                  return (
                    <li
                      key={source.id}
                      className="flex items-center gap-3 px-3.5 py-3"
                    >
                      <span className="flex size-8 items-center justify-center rounded-lg bg-[#F0F2F0] text-[#737D76]">
                        <SourceIcon className="size-4" />
                      </span>
                      <span className="min-w-0 flex-1 truncate text-sm text-[#414944]">
                        {source.title}
                      </span>
                      <span className="text-xs text-[#929A95]">
                        {source.kind}
                      </span>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="rounded-xl border border-dashed border-[#DCE2DE] px-4 py-5 text-center text-sm text-[#818984]">
                Add a source to give this notebook something to think with.
              </p>
            )}
            <form onSubmit={submitSource} className="flex gap-2">
              <Input
                value={sourceTitle}
                onChange={(event) => setSourceTitle(event.target.value)}
                placeholder="Paste a link or enter a source name"
                aria-label="Source link or name"
              />
              <Button
                type="submit"
                variant="outline"
                disabled={!sourceTitle.trim()}
                className="shrink-0 gap-1.5"
              >
                <Plus className="size-4" />
                Add source
              </Button>
            </form>
          </section>

          <section className="rounded-xl bg-[#F3F5F3] p-4">
            <div className="mb-3 flex items-center gap-2">
              <Sparkles className="size-4 text-[#9B792F]" />
              <h3 className="text-sm font-semibold text-[#343B37]">
                Ask this notebook
              </h3>
            </div>
            <form onSubmit={submitDetailQuestion} className="flex gap-2">
              <Input
                value={detailQuestion}
                onChange={(event) => {
                  setDetailQuestion(event.target.value);
                  setQuestionSubmitted(false);
                }}
                placeholder="Ask a question about these sources"
                aria-label="Question for this notebook"
              />
              <Button
                type="submit"
                disabled={!detailQuestion.trim()}
                className="shrink-0"
              >
                Ask
              </Button>
            </form>
            {questionSubmitted && (
              <p
                role="status"
                className="mt-3 text-xs leading-5 text-[#69736D]"
              >
                Question saved for this notebook. Connect the answer service to
                generate a response with source citations.
              </p>
            )}
          </section>
        </DialogContent>
      )}
    </Dialog>
  );
}

export default Dashboard;
