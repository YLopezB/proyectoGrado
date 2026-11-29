import { query } from '../../../shared/db.js';

export const findName = async (id) => (await query('SELECT name FROM areas WHERE id = $1', [id])).rows[0]?.name;

export const exists = async (id) => (await query('SELECT 1 FROM areas WHERE id = $1', [id])).rowCount > 0;
