import fs from 'fs';
import * as companyService from '../services/company.service.js';

export const get = async (req, res) => {
  res.setHeader('Cache-Control', 'no-cache');
  res.json(await companyService.getPublic());
};

// Sirve el logo o el fondo del inicio de sesión
export const image = (field) => async (req, res) => {
  const { path, contentType } = await companyService.getImage(field);
  res.setHeader('Content-Type', contentType);
  res.setHeader('Content-Security-Policy', "sandbox; default-src 'none'; img-src 'self' data:; style-src 'unsafe-inline'");
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'public, max-age=300');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
  fs.createReadStream(path).on('error', () => res.destroy()).pipe(res);
};

export const update = async (req, res) => {
  res.json(await companyService.update(req.body || {}, req.files));
};
