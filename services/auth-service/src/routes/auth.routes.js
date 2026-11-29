import express from 'express';
import { asyncHandler } from '../../../shared/errors.js';
import { authenticate } from '../../../shared/auth.js';
import { loginLimiter } from '../middlewares/rateLimit.middleware.js';
import * as authController from '../controllers/auth.controller.js';

const router = express.Router();

// POST /api/auth/login  { identifier, password }   identifier = usuario (ej. yalopezb) o documento
router.post('/login', loginLimiter, asyncHandler(authController.login));

// GET /api/auth/me  (permite sesión con cambio de contraseña pendiente)
router.get('/me', authenticate({ allowMustChange: true }), asyncHandler(authController.me));

// POST /api/auth/change-password  { currentPassword, newPassword }
router.post('/change-password', authenticate({ allowMustChange: true }), asyncHandler(authController.changePassword));

export default router;
