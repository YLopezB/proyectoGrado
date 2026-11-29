import crypto from 'crypto';
import multer from 'multer';
import { HttpError } from '../../../shared/errors.js';
import { TMP_DIR, MAX_FILE_BYTES } from '../helpers/storage.helper.js';

const upload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, TMP_DIR),
    filename: (req, file, cb) => cb(null, crypto.randomUUID()),
  }),
  limits: { fileSize: MAX_FILE_BYTES, files: 20 },
});

// Hasta 20 archivos en el campo "files"; traduce los errores de multer a HttpError
export const uploadFiles = (req, res, next) => {
  upload.array('files', 20)(req, res, (err) => {
    if (!err) return next();
    if (err.code === 'LIMIT_FILE_SIZE') return next(new HttpError(413, `Un archivo supera el máximo de ${MAX_FILE_BYTES / 1024 / 1024} MB`));
    if (err.code === 'LIMIT_FILE_COUNT' || err.code === 'LIMIT_UNEXPECTED_FILE') return next(new HttpError(400, 'Máximo 20 archivos por carga'));
    next(err);
  });
};
