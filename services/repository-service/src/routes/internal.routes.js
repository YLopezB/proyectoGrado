import express from 'express';
import { asyncHandler } from '../../../shared/errors.js';
import { internalOnly } from '../../../shared/auth.js';
import * as internalController from '../controllers/internal.controller.js';

const router = express.Router();

router.use(internalOnly);

// Elimina la foto y los adjuntos de tareas de una persona (lo invoca user-service al borrarla)
router.delete('/users/:id(\\d+)/files', asyncHandler(internalController.deleteUserFiles));

export default router;
