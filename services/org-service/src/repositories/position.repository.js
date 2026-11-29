import { query } from '../../../shared/db.js';

const SELECT = `SELECT p.id, p.name, p.area_id, p.description, p.reports_to_id, p.created_at,
    a.name AS area_name, r.name AS reports_to_name,
    (SELECT COUNT(*)::int FROM users u WHERE u.position_id = p.id AND u.active) AS people,
    (SELECT COALESCE(array_agg(u.name ORDER BY u.name), '{}') FROM users u WHERE u.position_id = p.id AND u.active) AS holders
  FROM positions p JOIN areas a ON a.id = p.area_id LEFT JOIN positions r ON r.id = p.reports_to_id`;

export const findById = async (id) => (await query(`${SELECT} WHERE p.id = $1`, [id])).rows[0];

// filtros: { areaId, q }
export async function list({ areaId, q }) {
  const conds = []; const params = [];
  if (areaId != null) { params.push(areaId); conds.push(`p.area_id = $${params.length}`); }
  if (q != null) { params.push(`%${q}%`); conds.push(`p.name ILIKE $${params.length}`); }
  return (await query(`${SELECT} ${conds.length ? 'WHERE ' + conds.join(' AND ') : ''} ORDER BY a.name, p.name`, params)).rows;
}

// ¿positionId es rootId o uno de sus subordinados (directos o indirectos)?
export const isUnder = async (positionId, rootId) => (await query(
  `WITH RECURSIVE d AS (SELECT id FROM positions WHERE id = $1 UNION SELECT p.id FROM positions p JOIN d ON p.reports_to_id = d.id)
   SELECT 1 FROM d WHERE id = $2`, [rootId, positionId])).rows.length > 0;

export const insert = async (d) => (await query(
  'INSERT INTO positions (name, area_id, description, reports_to_id) VALUES ($1,$2,$3,$4) RETURNING id',
  [d.name, d.areaId, d.description, d.reportsTo])).rows[0].id;

export const update = (id, d) =>
  query('UPDATE positions SET name=$1, area_id=$2, description=$3, reports_to_id=$4 WHERE id=$5',
    [d.name, d.areaId, d.description, d.reportsTo, id]);

export const remove = (id) => query('DELETE FROM positions WHERE id = $1', [id]);
