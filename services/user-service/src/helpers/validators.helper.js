import { HttpError } from '../../../shared/errors.js';

export const isDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s));

export const isEmail = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);

// Normaliza espacios y valida longitud; devuelve null si queda vacío
export const text = (v, max, label, { required = false } = {}) => {
  const s = String(v ?? '').trim().replace(/\s+/g, ' ');
  if (required && !s) throw new HttpError(400, `${label} es obligatorio`);
  if (s.length > max) throw new HttpError(400, `${label} es demasiado largo`);
  return s || null;
};
