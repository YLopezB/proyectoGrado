import fs from 'fs';
import * as fileService from '../services/file.service.js';
import { contentDisposition } from '../helpers/file.helper.js';

const stream = (res, path) => fs.createReadStream(path).on('error', () => res.destroy()).pipe(res);

export const list = async (req, res) => {
  res.json(await fileService.list(req.query));
};

export const upload = async (req, res) => {
  res.status(201).json(await fileService.upload(req.user, req.body || {}, req.files || []));
};

export const download = async (req, res) => {
  const { file, path } = await fileService.getForDownload(req.user, req.params.id);
  res.setHeader('Content-Type', 'application/octet-stream');
  res.setHeader('Content-Disposition', contentDisposition('attachment', file.original_name));
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Content-Length', file.size);
  stream(res, path);
};

export const preview = async (req, res) => {
  const { file, path, contentType } = await fileService.getForPreview(req.user, req.params.id);
  res.setHeader('Content-Type', contentType);
  res.setHeader('Content-Disposition', contentDisposition('inline', file.original_name));
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Content-Security-Policy', "sandbox; default-src 'none'; img-src 'self' data:; style-src 'unsafe-inline'");
  res.setHeader('Cache-Control', 'private, max-age=300');
  res.setHeader('Content-Length', file.size);
  stream(res, path);
};

export const remove = async (req, res) => {
  await fileService.remove(req.user, req.params.id);
  res.status(204).end();
};
