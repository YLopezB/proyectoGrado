import express from 'express';
import { asyncHandler } from '../../../shared/errors.js';
import { authenticate } from '../../../shared/auth.js';
import { uploadFiles } from '../middlewares/upload.middleware.js';
import * as folderController from '../controllers/folder.controller.js';
import * as fileController from '../controllers/file.controller.js';

const router = express.Router();

router.use(authenticate());

// Carpetas (árbol de la empresa)
router.get('/folders', asyncHandler(folderController.tree));

// GET /api/files?folderKind=area|position&folderId=&q=&format=pdf|word|excel|image|other
router.get('/', asyncHandler(fileController.list));

// POST /api/files  multipart: files[] + context (repo|avatar|post|task) + folderKind/folderId (repo) + userId (avatar, admin)
router.post('/', uploadFiles, asyncHandler(fileController.upload));

// Descarga / vista previa (solo imágenes y PDF) / borrado
router.get('/:id/download', asyncHandler(fileController.download));
router.get('/:id/preview', asyncHandler(fileController.preview));
router.delete('/:id', asyncHandler(fileController.remove));

export default router;
