// TODO: Grounded RAG orchestration. See /IMPLEMENTATION_PLAN.md, Phase 4.
// Steps:
// 1. Rewrite, step back, decompose, and optionally create HyDE queries.
// 2. Search Qdrant with mandatory notebook and eligible-source filters.
// 3. Fuse result lists with RRF and cap the context to a configured top-K.
// 4. Generate only from retrieved context; return explicit chunk/source citations.
// 5. Persist chat messages and citation metadata through Prisma.
