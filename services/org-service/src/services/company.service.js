import fs from 'fs';
import fsp from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import { HttpError } from '../../../shared/errors.js';
import * as companyRepository from '../repositories/company.repository.js';
import { COMPANY_DIR, IMG_TYPES, HEX, envDefaults, publicShape } from '../helpers/company.helper.js';

const rm = (p) => fsp.rm(p, { force: true }).catch(() => {});

// Configuración vigente: valores guardados por el administrador o, en su defecto, los del .env
async function load() {
  const d = envDefaults();
  const r = (await companyRepository.find()) || {};
  return {
    name: r.name || d.name,
    slogan: r.slogan || d.slogan,
    primaryColor: r.primary_color || d.primaryColor,
    accentColor: r.accent_color || d.accentColor,
    logoFile: r.logo_file || null,
    loginBgFile: r.login_bg_file || null,
    version: String(r.updated_at ? new Date(r.updated_at).getTime() : 0),
  };
}

export const getPublic = async () => publicShape(await load());

// field: 'logoFile' | 'loginBgFile'  ->  { path, contentType }
export async function getImage(field) {
  const file = (await load())[field];
  if (!file) throw new HttpError(404, 'No hay imagen personalizada');
  const p = path.join(COMPANY_DIR, path.basename(file));
  if (!fs.existsSync(p)) throw new HttpError(404, 'No hay imagen personalizada');
  return { path: p, contentType: IMG_TYPES[path.extname(file)] || 'application/octet-stream' };
}

export async function update(b, files) {
  const tmp = Object.values(files || {}).flat();
  try {
    const cur = await load();
    const next = { ...cur };
    if (b.name !== undefined) {
      const v = String(b.name).trim();
      if (!v || v.length > 120) throw new HttpError(400, 'El nombre de la empresa es obligatorio (máx. 120 caracteres)');
      next.name = v;
    }
    if (b.slogan !== undefined) {
      const v = String(b.slogan).trim();
      if (v.length > 200) throw new HttpError(400, 'El eslogan es demasiado largo (máx. 200)');
      next.slogan = v || envDefaults().slogan;
    }
    for (const [k, label] of [['primaryColor', 'principal'], ['accentColor', 'de acento']]) {
      if (b[k] !== undefined) {
        if (!HEX.test(b[k])) throw new HttpError(400, `El color ${label} debe tener formato #RRGGBB`);
        next[k] = b[k].toLowerCase();
      }
    }
    const old = [];
    const replace = (field, f, remove) => {
      if (f) {
        const ext = path.extname(f.originalname).toLowerCase();
        const stored = `${field === 'logoFile' ? 'logo' : 'login-bg'}-${crypto.randomUUID()}${ext}`;
        fs.renameSync(f.path, path.join(COMPANY_DIR, stored));
        if (cur[field]) old.push(cur[field]);
        next[field] = stored;
      } else if (remove === 'true' && cur[field]) {
        old.push(cur[field]);
        next[field] = null;
      }
    };
    replace('logoFile', files?.logo?.[0], b.removeLogo);
    replace('loginBgFile', files?.loginBg?.[0], b.removeLoginBg);

    await companyRepository.save(next);
    await Promise.all(old.map((f) => rm(path.join(COMPANY_DIR, path.basename(f)))));
    return publicShape(await load());
  } finally {
    await Promise.all(tmp.map((f) => rm(f.path))); // sobrantes (validación fallida o ya movidos)
  }
}
