import { query } from '../../../shared/db.js';

export const areas = async () => (await query('SELECT id, name, parent_id FROM areas ORDER BY name')).rows;

export const positions = async () => (await query('SELECT id, name, area_id FROM positions ORDER BY name')).rows;

export const companyName = async () => (await query('SELECT name FROM company WHERE id = 1')).rows[0]?.name;

// kind: 'area' | 'position' (validado antes de llamar)
export const folderExists = async (kind, id) =>
  (await query(`SELECT 1 FROM ${kind === 'area' ? 'areas' : 'positions'} WHERE id = $1`, [id])).rowCount > 0;
