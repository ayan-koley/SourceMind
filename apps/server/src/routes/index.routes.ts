import { Router } from 'express';
import multer from 'multer';
import { env } from '../config/clients.js';
import { createSource, deleteSource, getSourceStatus, reindexSource } from '../controllers/index.controller.js';
import { sourceTypeParamSchema } from '../schemas/index.js';

const router = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: env.MAX_UPLOAD_MB * 1024 * 1024, files: 1 },
});

router.post('/:sourceType', (req, res, next) => {
  const parsed = sourceTypeParamSchema.safeParse(req.params);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  if (parsed.data.sourceType === 'pdf' || parsed.data.sourceType === 'txt') {
    upload.single('file')(req, res, (error) => error ? next(error) : next());
  } else next();
}, createSource);
router.post('/:sourceId/reindex', reindexSource);
router.get('/:sourceId', getSourceStatus);
router.delete('/:sourceId', deleteSource);

export default router;
