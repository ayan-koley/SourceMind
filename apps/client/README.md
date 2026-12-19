# sourcemind — Complete Project Guide, Architecture & Routing

**sourcemind** is a dark-themed, source-grounded workspace (NotebookLM-style) built with React, TypeScript, Tailwind CSS, and shadcn/ui. It supports notebook management, source ingestion, grounded chat with clickable inline citations, authentication flows, and a 404 fallback.

---

## 1. Folder Structure (TypeScript)

```text
sourcemind/
├── public/
│   ├── logo.svg                         # Geodesic node logo (#FF385C)
│   └── logo.png                         # Public brand mark fallback
│
├── src/
│   ├── assets/
│   │   └── logo.png                     # Imported brand asset
│   │
│   ├── components/
│   │   ├── ui/                          # shadcn/ui primitives
│   │   │   ├── button.tsx
│   │   │   ├── card.tsx
│   │   │   ├── dialog.tsx               # "New notebook" & "Add source" modals
│   │   │   ├── input.tsx
│   │   │   ├── label.tsx
│   │   │   ├── scroll-area.tsx
│   │   │   ├── badge.tsx                # Source type & citation [1] pills
│   │   │   ├── separator.tsx
│   │   │   └── toast.tsx                # Bottom-right toast stack
│   │   │
│   │   ├── layout/
│   │   │   ├── Navbar.tsx               # Logo, route nav, user menu
│   │   │   └── AppShell.tsx             # Shared dark zinc-950 wrapper
│   │   │
│   │   ├── brand/
│   │   │   └── BrandLogo.tsx            # Inline SVG + "sourcemind" wordmark
│   │   │
│   │   ├── notebooks/
│   │   │   ├── NotebookCard.tsx         # Title, source count, updated date, delete
│   │   │   ├── CreateNotebookDialog.tsx
│   │   │   └── NotebookSearch.tsx
│   │   │
│   │   └── workspace/                   # 3-pane /notebook/:id workspace
│   │       ├── SourcesPanel.tsx         # Left pane: source list + add/delete
│   │       ├── AddSourceDialog.tsx      # Paste text / URL / note upload
│   │       ├── ChatPanel.tsx            # Center pane: messages + grounded Q&A input
│   │       ├── CitationBadge.tsx        # Clickable [1], [2] badge
│   │       └── SourceViewer.tsx         # Right pane: passage highlight & scroll
│   │
│   ├── pages/
│   │   ├── HomePage.tsx                 # /              ("Get started" hero)
│   │   ├── SignInPage.tsx               # /sign-in       (email + password)
│   │   ├── SignUpPage.tsx               # /sign-up       (name + email + password)
│   │   ├── NotebooksPage.tsx            # /notebooks     (grid list + search + create)
│   │   ├── NotebookDetailPage.tsx       # /notebook/:id  (3-pane citation workspace)
│   │   └── NotFoundPage.tsx             # *              (dark editorial 404 + diagnostics)
│   │
│   ├── context/
│   │   ├── AuthContext.tsx              # Session state, sign in/up/out
│   │   └── NotebookContext.tsx          # Notebooks, sources, active citation state
│   │
│   ├── data/
│   │   └── seedNotebooks.ts             # Mock notebooks, sources & chunked passages
│   │
│   ├── lib/
│   │   ├── utils.ts                     # shadcn cn() helper (clsx + tailwind-merge)
│   │   └── retrieval.ts                 # Keyword/chunk matcher returning citations
│   │
│   ├── routes/
│   │   └── AppRouter.tsx                # React Router v6 route definitions
│   │
│   ├── types/
│   │   └── notebook.ts                  # Notebook, Source, Chunk, Message & Citation types
│   │
│   ├── App.tsx
│   ├── main.tsx
│   └── index.css                        # Tailwind directives + dark CSS variables
│
├── components.json                      # shadcn/ui configuration
├── index.html
├── package.json
├── postcss.config.js
├── tailwind.config.ts
├── tsconfig.json
└── vite.config.ts