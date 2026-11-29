import express from 'express';
import { asyncHandler } from '../../../shared/errors.js';
import { authenticate, requirePerson } from '../../../shared/auth.js';
import * as chatController from '../controllers/chat.controller.js';

const router = express.Router();

router.use(authenticate(), requirePerson);

// Conversaciones recientes con el último mensaje y mensajes sin leer
router.get('/conversations', asyncHandler(chatController.conversations));

// GET /api/chat/messages?with=<userId>&limit=100
router.get('/messages', asyncHandler(chatController.messages));

// POST /api/chat/read { with }  -> marca la conversación como leída
router.post('/read', asyncHandler(chatController.markRead));

export default router;
