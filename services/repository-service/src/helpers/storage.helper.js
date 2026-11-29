import path from 'path';

export const DATA_DIR = process.env.DATA_DIR || '/data';
export const FILES_DIR = path.join(DATA_DIR, 'files');
export const TMP_DIR = path.join(DATA_DIR, 'tmp');
export const MAX_FILE_BYTES = Number(process.env.MAX_FILE_SIZE_MB || 50) * 1024 * 1024;
export const USER_QUOTA_BYTES = Number(process.env.USER_QUOTA_MB || 500) * 1024 * 1024;
export const BLOCKED_EXT = (process.env.BLOCKED_EXTENSIONS || 'exe,msi,bat,cmd,com,scr,vbs,ps1,jar,dll')
  .split(',').map((e) => e.trim().toLowerCase()).filter(Boolean);
// Antigüedad mínima de un archivo sin usar (portadas, adjuntos de tareas) antes de borrarlo
export const ORPHAN_GRACE_HOURS = Math.max(0, Math.floor(Number(process.env.ORPHAN_FILE_GRACE_HOURS ?? 24)));
