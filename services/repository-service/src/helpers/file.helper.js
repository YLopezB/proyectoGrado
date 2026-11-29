import fsp from 'fs/promises';
import path from 'path';
import { FILES_DIR } from './storage.helper.js';

export const PREVIEW_TYPES = {
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif',
  '.webp': 'image/webp', '.pdf': 'application/pdf',
};
export const IMAGE_EXT = ['.png', '.jpg', '.jpeg', '.webp'];
export const FORMATS = {
  pdf: ['.pdf'],
  word: ['.doc', '.docx', '.odt', '.rtf', '.txt'],
  excel: ['.xls', '.xlsx', '.csv', '.ods'],
  image: ['.png', '.jpg', '.jpeg', '.gif', '.webp', '.svg'],
};
export const CONTEXTS = { repo: 'docs', avatar: null, post: 'posts', task: 'tasks' }; // contexto -> permiso necesario

const fixName = (n) => Buffer.from(n, 'latin1').toString('utf8'); // multer entrega nombres en latin1
export const cleanName = (n) => path.basename(fixName(n)).replace(/[\x00-\x1f<>:"/\\|?*]/g, '_').slice(0, 200) || 'archivo';

export function categoryOf(mime, ext) {
  if (mime.startsWith('image/')) return 'image';
  if (mime === 'application/pdf' || mime.startsWith('text/') || /(msword|officedocument|opendocument|rtf|csv)/.test(mime)
    || ['.doc', '.docx', '.xls', '.xlsx', '.ppt', '.pptx', '.txt', '.csv', '.odt', '.ods', '.rtf'].includes(ext)) return 'document';
  return 'other';
}

export const rmQuiet = (p) => fsp.rm(p, { force: true }).catch(() => {});
export const diskPath = (f) => path.join(FILES_DIR, f.stored_name);
export const contentDisposition = (type, name) => `${type}; filename="${name.replace(/[^\x20-\x7e]/g, '_').replace(/"/g, '')}"; filename*=UTF-8''${encodeURIComponent(name)}`;
