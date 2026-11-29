import { query } from '../../../shared/db.js';

// ¿Hay publicaciones dirigidas solo a esta área?
export const existsForArea = async (areaId) =>
  (await query('SELECT 1 FROM posts WHERE audience_area_id = $1 LIMIT 1', [areaId])).rowCount > 0;
