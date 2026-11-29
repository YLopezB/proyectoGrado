import { query } from '../../../shared/db.js';

// Bases de datos creadas antes de existir esta tabla (el esquema inicial solo corre una vez)
export const ensureTable = () => query(`CREATE TABLE IF NOT EXISTS admin_account (
  id            INTEGER PRIMARY KEY CHECK (id = 1),
  password_hash TEXT        NOT NULL,
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
)`);

export const findPasswordHash = async () =>
  (await query('SELECT password_hash FROM admin_account WHERE id = 1')).rows[0]?.password_hash;

export const savePasswordHash = (hash) => query(
  `INSERT INTO admin_account (id, password_hash, updated_at) VALUES (1, $1, now())
   ON CONFLICT (id) DO UPDATE SET password_hash = EXCLUDED.password_hash, updated_at = now()`,
  [hash],
);
