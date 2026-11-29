import express from 'express';
import { asyncHandler } from '../../../shared/errors.js';
import { authenticate, requirePerm } from '../../../shared/auth.js';
import { uploadCompanyImages } from '../middlewares/upload.middleware.js';
import * as companyController from '../controllers/company.controller.js';

const router = express.Router();

// Público: lo necesita la pantalla de inicio de sesión
router.get('/', asyncHandler(companyController.get));
router.get('/logo', asyncHandler(companyController.image('logoFile')));
router.get('/login-bg', asyncHandler(companyController.image('loginBgFile')));

// PUT /api/company  multipart: name, slogan, primaryColor, accentColor, logo, loginBg, removeLogo, removeLoginBg
router.put('/', authenticate(), requirePerm('admin'), uploadCompanyImages, asyncHandler(companyController.update));

export default router;
