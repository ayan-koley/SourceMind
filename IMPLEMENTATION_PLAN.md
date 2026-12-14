# SourceMind implementation plan

This plan turns the architecture in `README.md` into an ordered backend build. The repository already has a Node/TypeScript server workspace, basic Express health route, Zod environment parsing, Prisma 7 configuration, and Docker Compose. Preserve those foundations while implementing the remaining features.

## Phase 1 — Foundation and contracts

1. Confirm local PostgreSQL, Redis, Qdrant, Cloudinary, Groq, and Crawl4AI settings; document required and optional variables in `apps/server/.env.example` without copying secrets from `.env`.
2. Complete runtime environment validation and initialize shared Prisma, Redis, Qdrant, Cloudinary, and Groq clients with safe lifecycle handling.
3. Design the PostgreSQL models and relations for users, notebooks, shares, sources, and chat messages. Include ownership, role, source type/status, timestamps, and indexes needed for notebook-scoped access.
4. Define Zod request/response schemas and shared API error conventions before implementing routes.

## Phase 2 — Notebook and access APIs

1. Add authentication/session integration and derive the acting user from trusted server-side identity.
2. Implement notebook create/list/read/delete operations in the service layer and expose them through routes.
3. Implement notebook sharing, role checks, and access rules in the service layer; enforce them on every notebook and source operation.
4. Validate route params, query strings, and bodies with the shared schemas.

## Phase 3 — Source ingestion and indexing

1. Define source records and lifecycle transitions: `PENDING → PROCESSING → READY` or `FAILED`.
2. Implement parsers for PDF/TXT, YouTube captions or Groq transcription, Crawl4AI pages, and raw text.
3. Implement Cloudinary upload/fetch helpers for file sources and cleanup behavior for failures/deletions.
4. Implement a BullMQ producer. Ingestion routes should validate, authorize, persist a pending source, enqueue a job, and return `202 Accepted` with the source ID.
5. Implement the worker to load source content, parse, chunk, embed, upsert notebook/source metadata into Qdrant, and update PostgreSQL status. Make retries and failure reporting safe and observable.
6. Add source status/read/delete endpoints and ensure vector cleanup follows source deletion.

## Phase 4 — Grounded chat and retrieval

1. Implement notebook-scoped retrieval and metadata filtering in Qdrant.
2. Add query rewriting, step-back prompting, decomposition, and HyDE as explicit, bounded query transformations.
3. Retrieve candidate chunks and fuse/rank them with reciprocal rank fusion (RRF); enforce top-K and source filters.
4. Generate answers using only retrieved source context. Return inline citation markers tied to source/chunk metadata and handle insufficient evidence explicitly.
5. Persist user/assistant messages and citation metadata in PostgreSQL; expose query and chat-history routes with access checks.

## Phase 5 — Runtime integration and hardening

1. Register route modules and middleware in `src/app.ts`; add consistent validation/error handling and graceful shutdown for HTTP, Redis, queue workers, and Prisma.
2. Complete package scripts and local service setup documentation; ensure `.env.example` matches actual environment parsing.
3. Add operational logging, queue health visibility, upload limits, timeouts, and cleanup policies.
4. Verify the application in dependency order: configuration and clients, database schema/migrations, API access, ingestion worker, then grounded query flow.

## Implementation boundaries

- Keep path registration and middleware in `routes/`, request handling in `controllers/`, business rules in `services/`, external integrations in `config/clients.ts` or focused service adapters, and asynchronous processing in `workers/`.
- Never trust a notebook ID from a request without checking the authenticated user's access.
- Keep all vector searches scoped to the active notebook and cite only chunks returned by retrieval.
- Do not put credentials in source control; `.env.example` contains names and safe placeholders only.

## Scaffold status

The files under `apps/server` contain implementation checklists, not completed feature implementations. Work through the phases above and replace each checklist with the tested code for that responsibility.
