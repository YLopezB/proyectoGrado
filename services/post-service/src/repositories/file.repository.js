import { query } from '../../../shared/db.js';

// Imagen subida en el contexto de publicaciones
export const isPostCover = async (fileId) =>
  (await query("SELECT 1 FROM files WHERE id::text = $1 AND context = 'post' AND category = 'image'", [fileId])).rowCount > 0;
