import { query } from '../../../shared/db.js';

export const find = async () => (await query('SELECT * FROM company WHERE id = 1')).rows[0];

export const save = (c) => query(
  `INSERT INTO company (id, name, slogan, primary_color, accent_color, logo_file, login_bg_file, updated_at)
   VALUES (1,$1,$2,$3,$4,$5,$6, now())
   ON CONFLICT (id) DO UPDATE SET name = $1, slogan = $2, primary_color = $3, accent_color = $4,
     logo_file = $5, login_bg_file = $6, updated_at = now()`,
  [c.name, c.slogan, c.primaryColor, c.accentColor, c.logoFile, c.loginBgFile],
);
