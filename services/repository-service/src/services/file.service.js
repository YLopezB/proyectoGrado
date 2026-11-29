import fs from 'fs';
import fsp from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import { HttpError } from '../../../shared/errors.js';
import { can } from '../../../shared/auth.js';
import * as fileRepository from '../repositories/file.repository.js';
import * as orgRepository from '../repositories/org.repository.js';
import * as userRepository from '../repositories/user.repository.js';
import { FILES_DIR, USER_QUOTA_BYTES, BLOCKED_EXT } from '../helpers/storage.helper.js';
import {
  PREVIEW_TYPES, IMAGE_EXT, FORMATS, CONTEXTS, cleanName, categoryOf, rmQuiet, diskPath,
} from '../helpers/file.helper.js';

/* ---------------------------------- Listado ---------------------------------- */
export function list(q) {
  const { folderKind, folderId } = q;
  const filters = {};
  if (folderKind === 'area' && /^\d+$/.test(folderId || '')) filters.areaFolderId = Number(folderId);
  else if (folderKind === 'position' && /^\d+$/.test(folderId || '')) filters.positionFolderId = Number(folderId);
  if (q.q) filters.q = String(q.q).trim();
  if (FORMATS[q.format]) filters.extensions = FORMATS[q.format];
  else if (q.format === 'other') filters.excludeExtensions = Object.values(FORMATS).flat();
  return fileRepository.listRepo(filters);
}

/* ---------------------------------- Subida ---------------------------------- */
export async function upload(user, b, files) {
  const cleanup = () => Promise.all(files.map((f) => rmQuiet(f.path)));
  const movedPaths = [];
  try {
    if (!files.length) throw new HttpError(400, 'No se recibió ningún archivo');
    const context = b.context || 'repo';
    if (!(context in CONTEXTS)) throw new HttpError(400, 'Contexto inválido');
    if (CONTEXTS[context] && !can(user, CONTEXTS[context])) throw new HttpError(403, 'No tienes permiso para subir este tipo de archivos');
    if (context !== 'repo' && files.length > 1) throw new HttpError(400, 'Solo se permite un archivo');

    // Carpeta del repositorio
    let folderKind = null; let folderId = null;
    if (context === 'repo' && b.folderKind) {
      folderKind = b.folderKind; folderId = Number(b.folderId);
      if (!['area', 'position'].includes(folderKind) || !Number.isInteger(folderId)) throw new HttpError(400, 'Carpeta inválida');
      if (!(await orgRepository.folderExists(folderKind, folderId))) throw new HttpError(400, 'La carpeta seleccionada no existe');
    }

    // Propietario
    let ownerId = user.id; // null para el administrador del .env
    let avatarUser = null;
    if (context === 'avatar') {
      avatarUser = user.id;
      if (b.userId !== undefined && b.userId !== '' && Number(b.userId) !== user.id) {
        if (!can(user, 'admin')) throw new HttpError(403, 'No puedes cambiar la foto de otra persona');
        avatarUser = Number(b.userId);
      }
      if (!Number.isInteger(avatarUser)) throw new HttpError(400, 'Indica a qué persona pertenece la foto');
      if (!(await userRepository.exists(avatarUser))) throw new HttpError(400, 'La persona no existe');
      ownerId = avatarUser;
    }

    const prepared = files.map((f) => {
      const name = cleanName(f.originalname);
      const ext = path.extname(name).toLowerCase();
      if (BLOCKED_EXT.includes(ext.slice(1))) throw new HttpError(400, `Tipo de archivo no permitido: ${ext}`);
      const mime = f.mimetype || 'application/octet-stream';
      if (context === 'avatar' || context === 'post') {
        if (!IMAGE_EXT.includes(ext)) throw new HttpError(400, 'La imagen debe ser JPG, PNG o WEBP');
        const limit = (context === 'avatar' ? 5 : 10) * 1024 * 1024;
        if (f.size > limit) throw new HttpError(413, `La imagen puede pesar máximo ${limit / 1024 / 1024} MB`);
      }
      return { tmp: f.path, name, ext, mime, size: f.size };
    });

    if (ownerId) {
      const used = await fileRepository.usedBytes(ownerId);
      const incoming = prepared.reduce((a, f) => a + f.size, 0);
      if (used + incoming > USER_QUOTA_BYTES) throw new HttpError(413, `Se superaría la cuota de almacenamiento (${USER_QUOTA_BYTES / 1024 / 1024} MB)`);
    }

    const saved = [];
    for (const f of prepared) {
      const id = crypto.randomUUID();
      const stored = `${id.slice(0, 2)}/${id}${f.ext}`;
      await fsp.mkdir(path.join(FILES_DIR, id.slice(0, 2)), { recursive: true });
      await fsp.rename(f.tmp, path.join(FILES_DIR, stored)); // mismo volumen: operación atómica
      movedPaths.push(path.join(FILES_DIR, stored));
      await fileRepository.insert({
        id, ownerId, uploaderName: user.name, originalName: f.name, storedName: stored, mimeType: f.mime,
        size: f.size, category: categoryOf(f.mime, f.ext), context, folderKind, folderId,
      });
      saved.push(id);
    }

    if (context === 'avatar') { // reemplaza la foto anterior
      const old = await userRepository.findPhoto(avatarUser);
      await userRepository.setPhoto(avatarUser, saved[0]);
      if (old) {
        await fileRepository.remove(old.id);
        await rmQuiet(diskPath(old));
      }
    }
    return fileRepository.findByIds(saved);
  } catch (e) {
    await cleanup();
    await Promise.all(movedPaths.map(rmQuiet));
    throw e;
  }
}

/* -------------------------- Descarga / vista previa / borrado -------------------------- */
async function loadAllowed(user, id) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) throw new HttpError(404, 'Archivo no encontrado');
  const f = await fileRepository.findById(id);
  if (!f) throw new HttpError(404, 'Archivo no encontrado');
  // adjuntos de tareas: solo quien creó o recibió la tarea
  if (f.context === 'task' && !can(user, 'admin') && f.owner_id !== user.id
    && !(await fileRepository.isTaskParticipant(f.id, user.id || 0))) {
    throw new HttpError(404, 'Archivo no encontrado');
  }
  return f;
}

const existingPath = (f) => {
  const p = diskPath(f);
  if (!fs.existsSync(p)) throw new HttpError(404, 'El archivo ya no existe en el almacenamiento');
  return p;
};

export async function getForDownload(user, id) {
  const file = await loadAllowed(user, id);
  return { file, path: existingPath(file) };
}

export async function getForPreview(user, id) {
  const file = await loadAllowed(user, id);
  const contentType = PREVIEW_TYPES[path.extname(file.original_name).toLowerCase()];
  if (!contentType) throw new HttpError(415, 'Este tipo de archivo no tiene vista previa');
  return { file, path: existingPath(file), contentType };
}

export async function remove(user, id) {
  const f = await loadAllowed(user, id);
  if (f.owner_id !== user.id && !can(user, 'admin')) throw new HttpError(403, 'Solo quien subió el archivo o un administrador puede eliminarlo');
  if (f.context === 'avatar') await userRepository.clearPhoto(f.id);
  await fileRepository.remove(f.id);
  await rmQuiet(diskPath(f));
}

/* ---------------------------------- Interno ---------------------------------- */
// Foto y adjuntos de tareas de una persona. Los documentos del repositorio y las portadas
// de publicaciones se conservan (owner_id pasa a NULL). Devuelve cuántos se borraron.
export async function deletePersonalFiles(userId) {
  const rows = await fileRepository.deletePersonal(userId);
  await Promise.all(rows.map((f) => fsp.rm(diskPath(f), { force: true }).catch(() => {})));
  return rows.length;
}
