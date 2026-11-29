import express from 'express';
import { asyncHandler } from '../../../shared/errors.js';
import { authenticate, requirePerm, requirePerson } from '../../../shared/auth.js';
import * as taskController from '../controllers/task.controller.js';

const router = express.Router();

router.use(authenticate(), requirePerson, requirePerm('tasks'));

// GET /api/tasks/stats?scope=mine|assigned   (assigned incluye las personas a las que he asignado tareas)
router.get('/stats', asyncHandler(taskController.stats));

// Campana de notificaciones (últimos 14 días)
router.get('/notifications', asyncHandler(taskController.notifications));

// GET /api/tasks?scope=mine|assigned&status=pending|done&q=&kind=&assignee=&date=AAAA-MM-DD&month=AAAA-MM
router.get('/', asyncHandler(taskController.list));

// POST /api/tasks { assignee_id, title, description, due_date, file_id }
router.post('/', asyncHandler(taskController.create));

// POST /api/tasks/:id/complete { note, file_id }   (solo quien la recibió)
router.post('/:id(\\d+)/complete', asyncHandler(taskController.complete));

// Eliminar: quien la creó (si sigue pendiente)
router.delete('/:id(\\d+)', asyncHandler(taskController.remove));

export default router;
