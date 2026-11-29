import { query } from '../../../shared/db.js';

const SELECT = `SELECT a.id, a.name, a.description, a.parent_id, a.leader_id, a.active, a.created_at,
    pa.name AS parent_name, l.name AS leader_name, l.photo_file_id AS leader_photo, lp.name AS leader_position,
    (SELECT COUNT(*)::int FROM users u WHERE u.area_id = a.id AND u.active) AS people,
    (SELECT COUNT(*)::int FROM areas c WHERE c.parent_id = a.id) AS subareas,
    (SELECT COUNT(*)::int FROM positions p WHERE p.area_id = a.id) AS positions
  FROM areas a
  LEFT JOIN areas pa ON pa.id = a.parent_id
  LEFT JOIN users l ON l.id = a.leader_id
  LEFT JOIN positions lp ON lp.id = l.position_id`;

export const findById = async (id) => (await query(`${SELECT} WHERE a.id = $1`, [id])).rows[0];

export const exists = async (id) => (await query('SELECT 1 FROM areas WHERE id = $1', [id])).rowCount > 0;

export const list = async (q) => (q
  ? await query(`${SELECT} WHERE a.name ILIKE $1 ORDER BY a.name`, [`%${q}%`])
  : await query(`${SELECT} ORDER BY a.name`)).rows;

// ¿areaId es rootId o una de sus subáreas?
export const isWithin = async (areaId, rootId) => (await query(
  `WITH RECURSIVE d AS (SELECT id FROM areas WHERE id = $1 UNION SELECT a.id FROM areas a JOIN d ON a.parent_id = d.id)
   SELECT 1 FROM d WHERE id = $2`, [rootId, areaId])).rows.length > 0;

export const insert = async (d) => (await query(
  'INSERT INTO areas (name, description, parent_id, active) VALUES ($1,$2,$3,$4) RETURNING id',
  [d.name, d.description, d.parentId, d.active])).rows[0].id;

export const update = (id, d) =>
  query('UPDATE areas SET name=$1, description=$2, parent_id=$3, leader_id=$4, active=$5 WHERE id=$6',
    [d.name, d.description, d.parentId, d.leaderId, d.active, id]);

export const remove = (id) => query('DELETE FROM areas WHERE id = $1', [id]);
