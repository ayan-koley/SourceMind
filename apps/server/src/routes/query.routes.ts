// Register grounded RAG query and chat history routes mounted under /query.
import { Router } from 'express';
import { createQuery, getChatHistory } from '../controllers/query.controller.js';

const router = Router();

// Ask a grounded question against a notebook (supports JSON and SSE streaming).
router.post('/', createQuery);
// Fetch cursor-paginated conversation history for a notebook.
router.get('/:notebookId/messages', getChatHistory);

export default router;
