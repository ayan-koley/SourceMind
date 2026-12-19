import { Router } from 'express';
import { createNotebook, listNotebookSources } from '../controllers/notebook.controller.js';
import { validateUser } from '../middleware/auth.middleware.js';

const router = Router();

router.use(validateUser);
router.post('/', createNotebook);
router.get('/:notebookId/sources', listNotebookSources);

export default router;
