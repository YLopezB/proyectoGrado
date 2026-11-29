import { query } from '../../../shared/db.js';

export const exists = async (id) => (await query('SELECT 1 FROM users WHERE id = $1', [id])).rowCount > 0;

// Archivo de la foto actual de la persona (id, stored_name)
export const findPhoto = async (userId) => (await query(
  'SELECT f.id, f.stored_name FROM users u JOIN files f ON f.id = u.photo_file_id WHERE u.id = $1', [userId])).rows[0];

export const setPhoto = (userId, fileId) =>
  query('UPDATE users SET photo_file_id = $1, updated_at = now() WHERE id = $2', [fileId, userId]);

export const clearPhoto = (fileId) => query('UPDATE users SET photo_file_id = NULL WHERE photo_file_id = $1', [fileId]);
