import { Router } from 'express';
import { createNotebook, listNotebookSources } from '../controllers/notebook.controller.js';

const router = Router();

router.post('/', createNotebook);
router.get('/:notebookId/sources', listNotebookSources);

export default router;
