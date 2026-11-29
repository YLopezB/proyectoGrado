import { query } from '../../../shared/db.js';

const SELECT = `SELECT u.id, u.username, u.document, u.first_name, u.second_name, u.last_name, u.second_last_name, u.name,
    u.email, u.phone, to_char(u.hire_date,'YYYY-MM-DD') AS hire_date, to_char(u.birth_date,'YYYY-MM-DD') AS birth_date,
    u.area_id, u.position_id, u.level, u.permissions, u.photo_file_id, u.active, u.must_change_password,
    u.emergency_name, u.emergency_phone, u.personal_email, u.personal_phone, u.created_at,
    a.name AS area_name, p.name AS position_name
  FROM users u LEFT JOIN areas a ON a.id = u.area_id LEFT JOIN positions p ON p.id = u.position_id`;

export const findById = async (id) => (await query(`${SELECT} WHERE u.id = $1`, [id])).rows[0];

export const exists = async (id) => (await query('SELECT id FROM users WHERE id = $1', [id])).rowCount > 0;

export const findDocument = async (id) => (await query('SELECT document FROM users WHERE id = $1', [id])).rows[0]?.document;

export const usernameTaken = async (username, exceptId) =>
  (await query('SELECT 1 FROM users WHERE username = $1 AND id <> $2', [username, exceptId])).rowCount > 0;

export const directory = async () => (await query(
  `SELECT u.id, u.name, u.username, u.area_id, u.position_id, u.level, u.photo_file_id, u.phone, u.email,
          a.name AS area_name, p.name AS position_name
   FROM users u LEFT JOIN areas a ON a.id = u.area_id LEFT JOIN positions p ON p.id = u.position_id
   WHERE u.active ORDER BY u.name`)).rows;

export const stats = async () => (await query(`SELECT COUNT(*)::int AS total, COUNT(*) FILTER (WHERE active)::int AS active,
    COUNT(*) FILTER (WHERE NOT active)::int AS inactive FROM users`)).rows[0];

// filtros: { q, areaId, status: 'active'|'inactive'|null }
export async function list({ q, areaId, status }) {
  const conds = []; const params = [];
  if (q) { params.push(`%${q}%`); conds.push(`(u.name ILIKE $${params.length} OR u.document ILIKE $${params.length} OR u.username ILIKE $${params.length} OR u.email ILIKE $${params.length})`); }
  if (areaId != null) { params.push(areaId); conds.push(`u.area_id = $${params.length}`); }
  if (status === 'active') conds.push('u.active');
  if (status === 'inactive') conds.push('NOT u.active');
  return (await query(`${SELECT} ${conds.length ? 'WHERE ' + conds.join(' AND ') : ''} ORDER BY u.name`, params)).rows;
}

export const updateContact = (id, c) => query(
  `UPDATE users SET emergency_name = $1, emergency_phone = $2, personal_email = $3, personal_phone = $4, updated_at = now() WHERE id = $5`,
  [c.emergencyName, c.emergencyPhone, c.personalEmail, c.personalPhone, id],
);

export const insert = async (d) => (await query(
  `INSERT INTO users (username, document, first_name, second_name, last_name, second_last_name, name, email, phone,
                      hire_date, birth_date, area_id, position_id, password_hash, must_change_password)
   VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,TRUE) RETURNING id`,
  [d.username, d.document, d.first_name, d.second_name, d.last_name, d.second_last_name, d.name, d.email ?? null, d.phone,
    d.hire_date, d.birth_date, d.area_id, d.position_id, d.passwordHash],
)).rows[0].id;

// Actualiza solo las columnas presentes en `fields` (claves = nombres de columna ya validados)
export function update(id, fields) {
  const cols = Object.keys(fields);
  return query(
    `UPDATE users SET ${cols.map((f, i) => `${f} = $${i + 1}`).join(', ')}, updated_at = now() WHERE id = $${cols.length + 1}`,
    [...cols.map((f) => fields[f]), id],
  );
}

export const updateAccess = (id, { level, permissions, active }) =>
  query('UPDATE users SET level = $1, permissions = $2, active = $3, updated_at = now() WHERE id = $4', [level, permissions, active, id]);

export const setPassword = (id, hash, { mustChange }) =>
  query('UPDATE users SET password_hash = $1, must_change_password = $2, updated_at = now() WHERE id = $3', [hash, mustChange, id]);

export const remove = (id) => query('DELETE FROM users WHERE id = $1', [id]);
