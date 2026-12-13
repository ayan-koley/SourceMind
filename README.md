# SourceMind

An AI-powered, source-grounded research assistant (NotebookLM-style) built with **TypeScript**, **Node.js**, **Prisma + PostgreSQL**, **BullMQ + Redis**, **Qdrant**, **Cloudinary**, **LangChain**, **Vercel AI SDK (Groq)**, and **Crawl4AI**. Upload documents, YouTube videos, web links, or raw text into notebooks, and ask questions answered strictly from your sources with inline citations.

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Runtime & Language** | Node.js + TypeScript |
| **Validation** | Zod |
| **Database & ORM** | PostgreSQL + Prisma |
| **File Storage** | Cloudinary |
| **Vector Database** | Qdrant |
| **Async Queue & Worker** | BullMQ + Redis |
| **LLM & Transcription** | Vercel AI SDK + Groq Provider (LLM & Whisper) |
| **RAG & Document Loaders** | LangChain |
| **Web Scraper** | Crawl4AI |

---

## Functional Requirements

### 1. Notebooks & Sharing
- **Notebook Management:** Users can create, view, and delete notebooks to organize sources by topic.
- **Notebook Sharing:** Users can share notebooks with other users with role/permission checks persisted in **PostgreSQL** via **Prisma**.
- **Request Validation:** All API payloads and environment variables are strictly validated at runtime with **Zod**.

### 2. Multi-Source Ingestion (Async Indexing)
- **Supported Sources:**
  - **Files:** Upload `PDF` (loaded via **LangChain**) and `TXT` files, stored in **Cloudinary**.
  - **YouTube Links:** Extract captions (`VTT`) or transcribe speech via **Groq Whisper**.
  - **Web Links:** Crawl and extract clean text/markdown via **Crawl4AI**.
  - **Raw Text:** Submit plain text directly.
- **Async Processing:** Ingestion endpoints (`POST /index/:source`) validate the payload, save initial state, enqueue a **BullMQ** job in **Redis**, and return `202 Accepted` immediately.
- **State Tracking:** A **BullMQ Worker** parses, chunks, embeds, and upserts vectors into **Qdrant** while updating source status (`PENDING` → `PROCESSING` → `READY` / `FAILED`) in **PostgreSQL**.

### 3. Grounded RAG Querying
- **Source-Only Answers:** Responses are generated strictly from the active notebook's indexed sources.
- **Query Enhancement:** Incoming queries are transformed via **Vercel AI SDK (Groq)** using:
  - History-aware **Query Rewriting**
  - **Step-Back Prompting**
  - **Query Decomposition**
  - **HyDE** (Hypothetical Document Embeddings)
- **Hybrid Retrieval & Fusion:** **LangChain** + **Qdrant** perform notebook-scoped search (`notebook_id` filter) combined with **RRF (Reciprocal Rank Fusion)** to rank top-K chunks.
- **Citations & Chat History:** **Vercel AI SDK (Groq)** streams/generates responses with inline citations (e.g., `[1]`, `[2]`), and messages are persisted in **PostgreSQL**.

---

## High-Level Design (HLD)

<img width="1717" height="1124" alt="SourceMind Architecture" src="https://github.com/user-attachments/assets/b7f272ea-7e4f-428c-8e93-5019287b59f3" />


---

## Project Folder Structure

A minimal monorepo layout with `apps/server` holding everything required for the backend—easy to navigate now and ready for `apps/web` later.

```text
SourceMind/
├── apps/
│   └── server/
│       ├── prisma/
│       │   └── schema.prisma             # PostgreSQL schema (User, Notebook, Share, Source, ChatMessage)
│       ├── src/
│       │   ├── config/
│       │   │   ├── env.ts                # Zod-validated environment variables
│       │   │   └── clients.ts            # Prisma, Redis, Qdrant, Cloudinary, and Groq (AI SDK) clients
│       │   ├── schemas/
│       │   │   └── index.ts              # Zod request/response validation schemas
│       │   ├── routes/
│       │   │   ├── auth.routes.ts        # Auth & user session endpoints
│       │   │   ├── notebook.routes.ts    # Notebook CRUD & sharing endpoints
│       │   │   ├── index.routes.ts       # POST /index/:source & source status endpoints
│       │   │   └── query.routes.ts       # POST /query & chat history endpoints
│       │   ├── services/
│       │   │   ├── notebook.service.ts   # Notebook & sharing business logic (Prisma)
│       │   │   ├── storage.service.ts    # Cloudinary upload/fetch helpers
│       │   │   ├── queue.service.ts      # BullMQ job producer
│       │   │   └── rag.service.ts        # LangChain retrieval + Qdrant/RRF + Vercel AI SDK (Groq)
│       │   ├── workers/
│       │   │   ├── index.worker.ts       # BullMQ worker: chunk, embed, Qdrant upsert, Prisma update
│       │   │   └── parsers.ts            # Extractors: PDF (LangChain), YouTube (VTT/Whisper), Crawl4AI, text
│       │   └── app.ts                    # App setup and server entry point
│       ├── .env.example                  # Required environment variables
│       ├── package.json                  # Server dependencies and scripts
│       └── tsconfig.json                 # TypeScript configuration
├── package.json                          # Root workspace scripts
└── README.md
```

> **Note:** Keep new backend files inside these flat `apps/server/src/` folders, and add `apps/web/` at the `apps/` level when you're ready to build the frontend.
