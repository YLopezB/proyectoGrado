import bcrypt from 'bcryptjs';
import { HttpError } from '../../../shared/errors.js';
import { LEVELS, PERMS, fullName, baseUsername } from '../../../shared/people.js';
import * as userRepository from '../repositories/user.repository.js';
import * as positionRepository from '../repositories/position.repository.js';
import * as areaRepository from '../repositories/area.repository.js';
import * as fileStorageService from './fileStorage.service.js';
import { isDate, isEmail, text } from '../helpers/validators.helper.js';

const notFound = () => new HttpError(404, 'Persona no encontrada');
const NAME_FIELDS = ['first_name', 'second_name', 'last_name', 'second_last_name'];

const handleUnique = (e) => {
  if (e.code === '23505') throw new HttpError(409, 'Ya existe una persona con ese documento');
  throw e;
};

async function parsePerson(b, { partial = false, existing } = {}) {
  const o = {};
  const has = (k) => !partial || b[k] !== undefined;
  if (has('first_name')) o.first_name = text(b.first_name, 60, 'El primer nombre', { required: true });
  if (has('second_name')) o.second_name = text(b.second_name, 60, 'El segundo nombre');
  if (has('last_name')) o.last_name = text(b.last_name, 60, 'El primer apellido', { required: true });
  if (has('second_last_name')) o.second_last_name = text(b.second_last_name, 60, 'El segundo apellido');
  if (has('document')) {
    const doc = String(b.document ?? '').trim();
    if (!/^[A-Za-z0-9.\-]{4,30}$/.test(doc)) throw new HttpError(400, 'El documento debe tener entre 4 y 30 caracteres alfanuméricos (se permiten . y -)');
    if (doc.toLowerCase() === process.env.ADMIN_USER.toLowerCase()) throw new HttpError(400, 'Ese documento está reservado');
    o.document = doc;
  }
  if (has('phone')) o.phone = text(b.phone, 30, 'El teléfono', { required: !partial });
  for (const k of ['hire_date', 'birth_date']) {
    if (has(k)) {
      const v = String(b[k] ?? '').trim();
      if (!v && !partial) throw new HttpError(400, `${k === 'hire_date' ? 'La fecha de ingreso' : 'La fecha de nacimiento'} es obligatoria`);
      if (v && !isDate(v)) throw new HttpError(400, 'Fecha inválida (AAAA-MM-DD)');
      o[k] = v || null;
    }
  }
  if (b.email !== undefined) {
    const email = text(b.email, 160, 'El correo');
    if (email && !isEmail(email)) throw new HttpError(400, 'Correo electrónico inválido');
    o.email = email;
  }
  if (has('area_id') || has('position_id')) {
    const areaId = Number(b.area_id ?? existing?.area_id);
    const positionId = Number(b.position_id ?? existing?.position_id);
    if (!Number.isInteger(areaId)) throw new HttpError(400, 'El área es obligatoria');
    if (!Number.isInteger(positionId)) throw new HttpError(400, 'El cargo es obligatorio');
    if (!(await positionRepository.belongsToArea(positionId, areaId))) throw new HttpError(400, 'El cargo seleccionado no pertenece al área');
    o.area_id = areaId;
    o.position_id = positionId;
  }
  return o;
}

async function uniqueUsername(p, exceptId = 0) {
  const base = baseUsername(p).slice(0, 30);
  for (let i = 0; i < 1000; i++) {
    const candidate = i === 0 ? base : `${base}${i + 1}`;
    if (!(await userRepository.usernameTaken(candidate, exceptId))) return candidate;
  }
  throw new HttpError(500, 'No se pudo generar el nombre de usuario');
}

/* ------------------------------ Cualquier persona ------------------------------ */
export const directory = () => userRepository.directory();

export const get = (id) => userRepository.findById(id);

export async function updateProfile(id, b) {
  const email = text(b.personal_email, 160, 'El correo personal');
  if (email && !isEmail(email)) throw new HttpError(400, 'Correo personal inválido');
  await userRepository.updateContact(id, {
    emergencyName: text(b.emergency_name, 120, 'El nombre de contacto'),
    emergencyPhone: text(b.emergency_phone, 30, 'El teléfono de contacto'),
    personalEmail: email,
    personalPhone: text(b.personal_phone, 30, 'El teléfono personal'),
  });
  return userRepository.findById(id);
}

/* ------------------------------ Administración ------------------------------ */
export const stats = () => userRepository.stats();

export const list = (q) => userRepository.list({
  q: String(q.q || '').trim(),
  areaId: /^\d+$/.test(q.areaId || '') ? Number(q.areaId) : null,
  status: ['active', 'inactive'].includes(q.status) ? q.status : null,
});

export async function getOrFail(id) {
  const u = await userRepository.findById(id);
  if (!u) throw notFound();
  return u;
}

export async function create(body) {
  const d = await parsePerson(body);
  const hash = await bcrypt.hash(d.document, 10);
  const name = fullName(d);
  const username = await uniqueUsername(d);
  try {
    const id = await userRepository.insert({ ...d, username, name, passwordHash: hash });
    return await userRepository.findById(id);
  } catch (e) { return handleUnique(e); }
}

export async function update(id, body) {
  const cur = await getOrFail(id);
  const d = await parsePerson(body, { partial: true, existing: cur });
  const merged = { ...cur, ...d };
  d.name = fullName(merged);
  // El usuario solo se regenera si de verdad cambió algún nombre o apellido: el formulario siempre
  // los envía, y regenerarlo sin cambios podía modificar el usuario con el que la persona inicia sesión.
  const namesChanged = NAME_FIELDS.some((k) => d[k] !== undefined && (d[k] ?? null) !== (cur[k] ?? null));
  if (namesChanged) d.username = await uniqueUsername(merged, cur.id);
  try {
    await userRepository.update(cur.id, d);
  } catch (e) { handleUnique(e); }
  // Si cambió de área, deja de ser responsable de áreas que ya no son suyas
  await areaRepository.clearLeaderOutsideOwnArea(cur.id);
  return userRepository.findById(cur.id);
}

export async function updateAccess(id, b) {
  const cur = await getOrFail(id);
  const level = b.level ?? cur.level;
  if (!LEVELS[level]) throw new HttpError(400, 'Nivel de acceso inválido');
  const perms = b.permissions ?? LEVELS[level].perms;
  if (!Array.isArray(perms) || perms.some((p) => !PERMS.includes(p))) throw new HttpError(400, 'Permisos inválidos');
  const active = b.active === undefined ? cur.active : !!b.active;
  await userRepository.updateAccess(cur.id, { level, permissions: PERMS.filter((p) => perms.includes(p)), active });
  // Una persona inactiva no puede ser responsable de un área (impedía editar el área)
  if (!active) await areaRepository.clearLeader(cur.id);
  return userRepository.findById(cur.id);
}

export async function resetPassword(id) {
  const document = await userRepository.findDocument(id);
  if (!document) throw notFound();
  await userRepository.setPassword(id, await bcrypt.hash(document, 10), { mustChange: true });
  return userRepository.findById(id);
}

export async function remove(id) {
  if (!(await userRepository.exists(id))) throw notFound();
  await fileStorageService.deleteUserFiles(id);
  await userRepository.remove(id);
}
