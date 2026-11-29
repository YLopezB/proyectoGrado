import path from 'path';
import crypto from 'crypto';
import multer from 'multer';
import { HttpError } from '../../../shared/errors.js';
import { COMPANY_DIR, IMG_TYPES } from '../helpers/company.helper.js';

const upload = multer({
  storage: multer.diskStorage({
    destination: (r, f, cb) => cb(null, COMPANY_DIR),
    filename: (r, f, cb) => cb(null, `tmp-${crypto.randomUUID()}`),
  }),
  limits: { fileSize: 10 * 1024 * 1024, files: 2 },
  fileFilter: (req, file, cb) => (IMG_TYPES[path.extname(file.originalname).toLowerCase()]
    ? cb(null, true) : cb(new HttpError(400, 'Formato de imagen no permitido (usa PNG, JPG, WEBP o SVG)'))),
});

// Logo y fondo del inicio de sesión (máx. 10 MB cada uno)
export const uploadCompanyImages = (req, res, next) => {
  upload.fields([{ name: 'logo', maxCount: 1 }, { name: 'loginBg', maxCount: 1 }])(req, res, (err) => {
    if (!err) return next();
    if (err.code === 'LIMIT_FILE_SIZE') return next(new HttpError(413, 'Las imágenes pueden pesar máximo 10 MB'));
    next(err);
  });
};
