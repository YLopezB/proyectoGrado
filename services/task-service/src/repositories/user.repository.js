import { query } from '../../../shared/db.js';

export const findActive = async (id) =>
  (await query('SELECT id, area_id, position_id, permissions FROM users WHERE id = $1 AND active', [id])).rows[0];

export const findHierarchy = async (id) =>
  (await query('SELECT level, area_id, position_id FROM users WHERE id = $1', [id])).rows[0];

// ¿areaId es rootAreaId o una de sus subáreas?
export const isAreaWithin = async (areaId, rootAreaId) => (await query(
  `WITH RECURSIVE d AS (SELECT id FROM areas WHERE id = $1 UNION SELECT a.id FROM areas a JOIN d ON a.parent_id = d.id)
   SELECT 1 FROM d WHERE id = $2`, [rootAreaId, areaId])).rowCount > 0;

// ¿El cargo positionId reporta (directa o indirectamente) a managerPositionId?
export const positionReportsTo = async (positionId, managerPositionId) => (await query(
  `WITH RECURSIVE up AS (SELECT id, reports_to_id FROM positions WHERE id = $1
     UNION SELECT p.id, p.reports_to_id FROM positions p JOIN up ON p.id = up.reports_to_id)
   SELECT 1 FROM up WHERE id = $2`, [positionId, managerPositionId])).rowCount > 0;
