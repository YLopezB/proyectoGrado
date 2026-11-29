import { query } from '../../../shared/db.js';

// Quita a la persona como responsable de todas sus áreas
export const clearLeader = (userId) => query('UPDATE areas SET leader_id = NULL WHERE leader_id = $1', [userId]);

// Quita a la persona como responsable de las áreas que ya no son la suya
export const clearLeaderOutsideOwnArea = (userId) =>
  query('UPDATE areas SET leader_id = NULL WHERE leader_id = $1 AND id <> COALESCE((SELECT area_id FROM users WHERE id = $1), 0)', [userId]);
