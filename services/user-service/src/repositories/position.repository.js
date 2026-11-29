import { query } from '../../../shared/db.js';

export const belongsToArea = async (positionId, areaId) =>
  (await query('SELECT 1 FROM positions WHERE id = $1 AND area_id = $2', [positionId, areaId])).rowCount > 0;
