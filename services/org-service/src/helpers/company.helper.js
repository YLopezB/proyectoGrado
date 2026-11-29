import path from 'path';

// Configuración de la empresa: valores por defecto del .env, editables por el administrador.
export const COMPANY_DIR = path.join(process.env.DATA_DIR || '/data', 'company');

export const IMG_TYPES = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' };

export const HEX = /^#[0-9a-fA-F]{6}$/;

export const envDefaults = () => ({
  name: process.env.COMPANY_NAME || 'Nombre empresa',
  slogan: process.env.COMPANY_SLOGAN || 'Eslogan empresarial',
  primaryColor: process.env.COMPANY_PRIMARY_COLOR || '#184f5b',
  accentColor: process.env.COMPANY_ACCENT_COLOR || '#e8f0f0',
});

export const publicShape = (c) => ({
  name: c.name, slogan: c.slogan, primaryColor: c.primaryColor, accentColor: c.accentColor,
  hasLogo: !!c.logoFile, hasLoginBg: !!c.loginBgFile, version: c.version,
  loginText: process.env.COMPANY_LOGIN_TEXT || 'Una solución simple a la comunicación de tu organización',
  helpUrl: process.env.HELP_URL || '',
  developerName: process.env.DEVELOPER_NAME || 'Yeison Andres López Burbano',
  developerUrl: process.env.DEVELOPER_URL || '',
  appVersion: process.env.APP_VERSION || '1.0.0',
});
