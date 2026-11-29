import { query } from '../../../shared/db.js';

const SELECT = `SELECT f.id, f.owner_id, f.uploader_name, f.original_name, f.mime_type, f.size, f.category, f.context,
                       f.folder_kind, f.folder_id, f.created_at
                FROM files f`;
const shape = (r) => ({ ...r, size: Number(r.size) }); // BIGINT llega como texto

const PERSONAL_CONTEXTS = "('avatar','task')";

export const findById = async (id) => (await query('SELECT * FROM files WHERE id = $1', [id])).rows[0];

export const findByIds = async (ids) =>
  (await query(`${SELECT} WHERE f.id = ANY($1::uuid[]) ORDER BY f.created_at`, [ids])).rows.map(shape);

// filtros: { areaFolderId, positionFolderId, q, extensions[], excludeExtensions[] }
export async function listRepo({ areaFolderId, positionFolderId, q, extensions, excludeExtensions }) {
  const conds = ["f.context = 'repo'"]; const params = [];
  if (areaFolderId != null) {
    // el área, sus subáreas y los cargos de todas ellas
    params.push(areaFolderId);
    conds.push(`((f.folder_kind = 'area' AND f.folder_id IN (WITH RECURSIVE d AS (SELECT id FROM areas WHERE id = $${params.length}
        UNION SELECT a.id FROM areas a JOIN d ON a.parent_id = d.id) SELECT id FROM d))
      OR (f.folder_kind = 'position' AND f.folder_id IN (WITH RECURSIVE d AS (SELECT id FROM areas WHERE id = $${params.length}
        UNION SELECT a.id FROM areas a JOIN d ON a.parent_id = d.id) SELECT p.id FROM positions p JOIN d ON p.area_id = d.id)))`);
  } else if (positionFolderId != null) {
    params.push(positionFolderId);
    conds.push(`(f.folder_kind = 'position' AND f.folder_id = $${params.length})`);
  }
  if (q != null) { params.push(`%${q}%`); conds.push(`f.original_name ILIKE $${params.length}`); }
  if (extensions) {
    params.push(extensions.map((e) => `%${e}`));
    conds.push(`lower(f.original_name) LIKE ANY($${params.length}::text[])`);
  } else if (excludeExtensions) {
    params.push(excludeExtensions.map((e) => `%${e}`));
    conds.push(`NOT (lower(f.original_name) LIKE ANY($${params.length}::text[]))`);
  }
  return (await query(`${SELECT} WHERE ${conds.join(' AND ')} ORDER BY f.created_at DESC LIMIT 1000`, params)).rows.map(shape);
}

export const repoCountsByFolder = async () => (await query(
  `SELECT folder_kind, folder_id, COUNT(*)::int AS n FROM files WHERE context = 'repo' GROUP BY 1, 2`)).rows;

export const countRepo = async () => (await query("SELECT COUNT(*)::int AS n FROM files WHERE context = 'repo'")).rows[0].n;

export const usedBytes = async (ownerId) =>
  Number((await query('SELECT COALESCE(SUM(size),0) AS s FROM files WHERE owner_id = $1', [ownerId])).rows[0].s);

export const insert = (f) => query(
  `INSERT INTO files (id, owner_id, uploader_name, original_name, stored_name, mime_type, size, category, context, folder_kind, folder_id)
   VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
  [f.id, f.ownerId, f.uploaderName, f.originalName, f.storedName, f.mimeType, f.size, f.category, f.context, f.folderKind, f.folderId],
);

export const remove = (id) => query('DELETE FROM files WHERE id = $1', [id]);

// ¿La persona creó o recibió la tarea a la que pertenece el adjunto?
export const isTaskParticipant = async (fileId, userId) => (await query(
  `SELECT 1 FROM tasks WHERE (file_id = $1 OR completion_file_id = $1) AND (creator_id = $2 OR assignee_id = $2) LIMIT 1`,
  [fileId, userId])).rowCount > 0;

// Borra la foto y los adjuntos de tareas de una persona; devuelve las filas borradas
export async function deletePersonal(ownerId) {
  const { rows } = await query(`SELECT id, stored_name FROM files WHERE owner_id = $1 AND context IN ${PERSONAL_CONTEXTS}`, [ownerId]);
  await query(`DELETE FROM files WHERE owner_id = $1 AND context IN ${PERSONAL_CONTEXTS}`, [ownerId]);
  return rows;
}

// Borra las portadas que ninguna publicación usa y los adjuntos que ninguna tarea usa, con más de
// `graceHours` de antigüedad (el margen evita borrar lo recién subido cuya publicación o tarea aún se crea).
// Devuelve las filas borradas.
export const deleteOrphans = async (graceHours) => (await query(
  `DELETE FROM files f
   WHERE f.created_at < now() - make_interval(hours => $1::int)
     AND ((f.context = 'post' AND NOT EXISTS (SELECT 1 FROM posts p WHERE p.cover_file_id = f.id))
       OR (f.context = 'task' AND NOT EXISTS (SELECT 1 FROM tasks t WHERE t.file_id = f.id OR t.completion_file_id = f.id)))
   RETURNING f.id, f.stored_name`, [graceHours])).rows;
