import { Router } from 'express';
import { createNotebook, listNotebooks, listNotebookSources } from '../controllers/notebook.controller.js';
import { validateUser } from '../middleware/auth.middleware.js';

const router = Router();

router.use(validateUser);
router.get('/', listNotebooks);
router.post('/', createNotebook);
router.get('/:notebookId/sources', listNotebookSources);

export default router;
