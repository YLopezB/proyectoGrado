import express from 'express';
import { asyncHandler } from '../../../shared/errors.js';
import { authenticate, requirePerm, requirePerson } from '../../../shared/auth.js';
import * as userController from '../controllers/user.controller.js';

const router = express.Router();

/* ---------------------------------------------------------------------------------------
 *  Rutas para cualquier persona autenticada
 * ------------------------------------------------------------------------------------- */
router.get('/directory', authenticate(), asyncHandler(userController.directory));

// Mi perfil
router.get('/me', authenticate(), requirePerson, asyncHandler(userController.getProfile));
router.put('/me', authenticate(), requirePerson, asyncHandler(userController.updateProfile));

/* ---------------------------------------------------------------------------------------
 *  Administración de personas (permiso "admin")
 * ------------------------------------------------------------------------------------- */
const admin = [authenticate(), requirePerm('admin')];

router.get('/stats', ...admin, asyncHandler(userController.stats));
router.get('/', ...admin, asyncHandler(userController.list));
router.get('/:id(\\d+)', ...admin, asyncHandler(userController.get));

// POST /api/users -> la contraseña inicial es el número de documento (debe cambiarla al ingresar)
router.post('/', ...admin, asyncHandler(userController.create));

// PUT /api/users/:id -> datos de la persona
router.put('/:id(\\d+)', ...admin, asyncHandler(userController.update));

// PUT /api/users/:id/access  { level, permissions[], active }
router.put('/:id(\\d+)/access', ...admin, asyncHandler(userController.updateAccess));

// POST /api/users/:id/reset-password -> vuelve a dejar el documento como contraseña
router.post('/:id(\\d+)/reset-password', ...admin, asyncHandler(userController.resetPassword));

// DELETE /api/users/:id  (borra su foto y adjuntos de tareas; los documentos del repositorio se conservan)
router.delete('/:id(\\d+)', ...admin, asyncHandler(userController.remove));

export default router;
