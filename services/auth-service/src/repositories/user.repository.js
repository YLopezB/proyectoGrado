import { query } from '../../../shared/db.js';

const USER_SQL = `SELECT u.*, a.name AS area_name, p.name AS position_name
                  FROM users u LEFT JOIN areas a ON a.id = u.area_id LEFT JOIN positions p ON p.id = u.position_id`;

// Usuario (nombre de usuario) o número de documento
export const findByIdentifier = async (identifier) =>
  (await query(`${USER_SQL} WHERE lower(u.username) = lower($1) OR u.document = $1 LIMIT 1`, [identifier])).rows[0];

export const findById = async (id) => (await query(`${USER_SQL} WHERE u.id = $1`, [id])).rows[0];

export const findRawById = async (id) => (await query('SELECT * FROM users WHERE id = $1', [id])).rows[0];

export const updatePassword = (id, hash) =>
  query('UPDATE users SET password_hash = $1, must_change_password = FALSE, updated_at = now() WHERE id = $2', [hash, id]);
