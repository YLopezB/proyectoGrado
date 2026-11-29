import { query } from '../../../shared/db.js';

// Adjunto de tarea subido por la persona
export const findTaskFileId = async (fileId, ownerId) =>
  (await query("SELECT id FROM files WHERE id::text = $1 AND context = 'task' AND owner_id = $2", [fileId, ownerId])).rows[0]?.id;
