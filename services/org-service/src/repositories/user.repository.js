import { query } from '../../../shared/db.js';

export const findActive = async (id) => (await query('SELECT area_id FROM users WHERE id = $1 AND active', [id])).rows[0];

// Personas (activas o no) asignadas a un área o a un cargo
export const countInArea = async (areaId) =>
  (await query('SELECT COUNT(*)::int AS n FROM users WHERE area_id = $1', [areaId])).rows[0].n;

export const countInPosition = async (positionId) =>
  (await query('SELECT COUNT(*)::int AS n FROM users WHERE position_id = $1', [positionId])).rows[0].n;
