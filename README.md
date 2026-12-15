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
│       │   ├── controllers/
│       │   │   ├── index.controller.ts   # Ingestion, source status, and source deletion handlers
│       │   │   ├── notebook.controller.ts # Notebook creation and source listing handlers
│       │   │   └── query.controller.ts   # Grounded query and chat history handlers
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
│       │   │   ├── embeddings.ts         # Shared Hugging Face embedding model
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

---

## Ingestion API (implemented)

Start the local PostgreSQL, Redis, and Qdrant services from `apps/server/docker-compose.yml`, configure `apps/server/.env`, then apply the Prisma migration and start the API:

```bash
docker compose --env-file apps/server/.env -f apps/server/docker-compose.yml up -d
npm --workspace=apps/server run prisma:generate
npm --workspace=apps/server run prisma:migrate
npm run dev:server
```

The API starts a BullMQ indexing worker in the same process. The first indexing run downloads the configured Hugging Face Transformers embedding model. File sources require valid Cloudinary credentials; the worker fetches files through Cloudinary's signed download API so restricted delivery URLs do not block indexing. Web sources use Crawl4AI Cloud and require `CRAWL4AI_API_KEY`; a local crawler container is not required.

### Endpoints

| Method | Path | Body / result |
| :--- | :--- | :--- |
| `POST` | `/notebooks` | JSON `{ "title": "Research" }`; returns the new notebook and ID. |
| `POST` | `/index/text` | JSON `{ "notebookId": "...", "text": "...", "title": "Optional title" }`. |
| `POST` | `/index/youtube` | JSON `{ "notebookId": "...", "url": "https://www.youtube.com/watch?v=..." }`. Uses available English captions. |
| `POST` | `/index/web` | JSON `{ "notebookId": "...", "url": "https://example.com/article" }`. Crawled by Crawl4AI. |
| `POST` | `/index/pdf` or `/index/txt` | `multipart/form-data` with `notebookId` and `file`; uploads to Cloudinary. Maximum size is `MAX_UPLOAD_MB`. |
| `GET` | `/index/:sourceId` | Source status, error, chunk count, and metadata. |
| `POST` | `/index/:sourceId/reindex` | Reprocesses an existing source using current parsers and location metadata. |
| `GET` | `/notebooks/:notebookId/sources` | Sources belonging to the notebook. |
| `DELETE` | `/index/:sourceId` | Removes source vectors, stored file (if any), and database record. |

Ingestion requests return `202 Accepted` with a `sourceId` and queue job ID. Poll the status endpoint until the source reaches `READY` or `FAILED`. The current MVP API does not yet include authentication or notebook sharing, so run it only in a trusted development environment until those controls are implemented.

### Query API (implemented)

`POST /query` answers from chunks whose Qdrant payload `notebookId` matches the request and whose source status is `READY`. Before search, Groq rewrites the question with recent chat history, writes a step-back question, splits it into at most three sub-questions, and drafts a hypothetical source passage (HyDE). Each variant is embedded with the same local Hugging Face model used at index time. Qdrant returns a candidate list per variant, reciprocal rank fusion keeps the top 8 chunks, and Groq writes the answer using only those excerpts with inline markers such as `[1]`. User and assistant messages, including citation metadata, are stored in PostgreSQL. Apply the chat-message migration with `npm --workspace=apps/server run prisma:migrate` before the first query.

| Method | Path | Body / result |
| :--- | :--- | :--- |
| `POST` | `/query` | JSON `{ "notebookId": "...", "query": "...", "sourceIds": ["optional"], "stream": false }`. Returns `answer`, `citations`, `messageId`, `userMessageId`, and `insufficientEvidence`. |
| `POST` | `/query` with `"stream": true` | Server-sent events. `token` events carry `{ "text" }` deltas. The final `done` event carries the same JSON body as the non-streaming response. Failures after the stream opens arrive as an `error` event. |
| `GET` | `/query/:notebookId/messages` | Query `limit` (1–100, default 50) and optional `cursor`. Returns the page oldest-first and `nextCursor` for the next older page. |

`sourceIds` limits retrieval to those notebook sources. When retrieval finds no excerpts, the API still stores the turn and returns `insufficientEvidence: true` with an explicit message instead of calling the model. Answering from retrieved chunks requires `GROQ_API_KEY`. `GROQ_CHAT_MODEL` selects the Groq model and defaults to `llama-3.3-70b-versatile`.
