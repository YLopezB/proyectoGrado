import { query } from '../../../shared/db.js';

export const findActive = async (id) => (await query('SELECT area_id FROM users WHERE id = $1 AND active', [id])).rows[0];
