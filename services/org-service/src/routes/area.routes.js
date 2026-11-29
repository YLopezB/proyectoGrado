import express from 'express';
import { asyncHandler } from '../../../shared/errors.js';
import { authenticate, requirePerm } from '../../../shared/auth.js';
import * as areaController from '../controllers/area.controller.js';

const router = express.Router();

router.use(authenticate());

router.get('/', asyncHandler(areaController.list));
router.get('/:id(\\d+)', asyncHandler(areaController.get));
router.post('/', requirePerm('admin'), asyncHandler(areaController.create));
router.put('/:id(\\d+)', requirePerm('admin'), asyncHandler(areaController.update));
router.delete('/:id(\\d+)', requirePerm('admin'), asyncHandler(areaController.remove));

export default router;
