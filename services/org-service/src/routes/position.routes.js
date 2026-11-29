import express from 'express';
import { asyncHandler } from '../../../shared/errors.js';
import { authenticate, requirePerm } from '../../../shared/auth.js';
import * as positionController from '../controllers/position.controller.js';

const router = express.Router();

router.use(authenticate());

router.get('/', asyncHandler(positionController.list));
router.post('/', requirePerm('admin'), asyncHandler(positionController.create));
router.put('/:id(\\d+)', requirePerm('admin'), asyncHandler(positionController.update));
router.delete('/:id(\\d+)', requirePerm('admin'), asyncHandler(positionController.remove));

export default router;
