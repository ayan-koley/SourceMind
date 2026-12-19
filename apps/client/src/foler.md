sourcemind/
├── public/
│   └── logo.svg                      # Geodesic node logo (#FF385C)
│
├── src/
│   ├── assets/
│   │   └── logo.png                  # Original brand mark
│   │
│   ├── components/
│   │   ├── ui/                       # shadcn/ui primitives
│   │   │   ├── button.jsx
│   │   │   ├── card.jsx
│   │   │   ├── dialog.jsx            # "New notebook" & "Add source" modals
│   │   │   ├── input.jsx
│   │   │   ├── label.jsx
│   │   │   ├── scroll-area.jsx
│   │   │   ├── badge.jsx             # Source type & citation [1] pills
│   │   │   ├── separator.jsx
│   │   │   └── toast.jsx             # Bottom-right toast stack
│   │   │
│   │   ├── layout/
│   │   │   ├── Navbar.jsx            # Logo, route nav, user menu
│   │   │   └── AppShell.jsx          # Shared dark zinc-950 wrapper
│   │   │
│   │   ├── brand/
│   │   │   └── BrandLogo.jsx         # Inline SVG + "sourcemind" wordmark
│   │   │
│   │   ├── notebooks/
│   │   │   ├── NotebookCard.jsx      # Title, source count, updated date, delete
│   │   │   ├── CreateNotebookDialog.jsx
│   │   │   └── NotebookSearch.jsx
│   │   │
│   │   └── workspace/                # 3-pane /notebook/:id workspace
│   │       ├── SourcesPanel.jsx      # Left pane: source list + add/delete
│   │       ├── AddSourceDialog.jsx   # Paste text / URL / note upload
│   │       ├── ChatPanel.jsx         # Center pane: messages + grounded Q&A input
│   │       ├── CitationBadge.jsx     # Clickable [1], [2] badge
│   │       └── SourceViewer.jsx      # Right pane: exact passage highlight & scroll
│   │
│   ├── pages/
│   │   ├── HomePage.jsx              # /            ("Get started" hero)
│   │   ├── SignInPage.jsx            # /sign-in     (email + password)
│   │   ├── SignUpPage.jsx            # /sign-up     (name + email + password)
│   │   ├── NotebooksPage.jsx         # /notebooks   (grid list + search + create)
│   │   ├── NotebookDetailPage.jsx    # /notebook/:id (3-pane citation workspace)
│   │   └── NotFoundPage.jsx          # *            (dark editorial 404 + diagnostics)
│   │
│   ├── context/
│   │   ├── AuthContext.jsx           # Session state, sign in/up/out
│   │   └── NotebookContext.jsx       # Notebooks, sources, active citation state
│   │
│   ├── data/
│   │   └── seedNotebooks.js          # Mock notebooks, sources & chunked passages
│   │
│   ├── lib/
│   │   ├── utils.js                  # shadcn cn() helper (clsx + tailwind-merge)
│   │   └── retrieval.js              # Keyword/chunk matcher that returns citations
│   │
│   ├── routes/
│   │   └── AppRouter.jsx             # React Router v6 route definitions
│   │
│   ├── App.jsx
│   ├── main.jsx
│   └── index.css                     # Tailwind directives + dark CSS variables
│
├── components.json                   # shadcn/ui configuration
├── index.html
├── package.json
├── postcss.config.js
├── tailwind.config.js
└── vite.config.js