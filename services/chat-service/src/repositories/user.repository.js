import { query } from '../../../shared/db.js';

export const isActive = async (id) => !!(await query('SELECT active FROM users WHERE id = $1', [id])).rows[0]?.active;

export const findAuth = async (id) => (await query('SELECT active, password_hash FROM users WHERE id = $1', [id])).rows[0];
