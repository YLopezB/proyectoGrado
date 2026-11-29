import { HttpError } from '../../../shared/errors.js';
import * as positionRepository from '../repositories/position.repository.js';
import * as areaRepository from '../repositories/area.repository.js';
import * as fileRepository from '../repositories/file.repository.js';
import * as userRepository from '../repositories/user.repository.js';
import { isBlank } from '../helpers/validators.helper.js';

const notFound = () => new HttpError(404, 'Cargo no encontrado');
const dup = (e) => { if (e.code === '23505') throw new HttpError(409, 'Ya existe un cargo con ese nombre en el área'); throw e; };

async function parse(b, id) {
  const name = String(b.name ?? '').trim();
  if (!name || name.length > 120) throw new HttpError(400, 'El nombre del cargo es obligatorio (máx. 120 caracteres)');
  const description = String(b.description ?? '').trim();
  if (!description) throw new HttpError(400, 'La descripción de responsabilidades es obligatoria');
  const areaId = Number(b.area_id);
  const areaExists = await areaRepository.exists(areaId);
  if (!Number.isInteger(areaId) || !areaExists) throw new HttpError(400, 'El área seleccionada no existe');

  let reportsTo = null;
  if (!isBlank(b.reports_to_id)) {
    reportsTo = Number(b.reports_to_id);
    if (!(await positionRepository.findById(reportsTo))) throw new HttpError(400, 'El cargo al que reporta no existe');
    if (id && (await positionRepository.isUnder(reportsTo, id))) {
      throw new HttpError(400, 'Un cargo no puede reportar a sí mismo ni a uno de sus subordinados');
    }
  }
  return { name, description, areaId, reportsTo };
}

export const list = (q) => positionRepository.list({
  areaId: /^\d+$/.test(q.areaId || '') ? Number(q.areaId) : null,
  q: q.q ? String(q.q).trim() : null,
});

async function getOrFail(id) {
  const p = await positionRepository.findById(id);
  if (!p) throw notFound();
  return p;
}

export async function create(body) {
  const d = await parse(body, null);
  try {
    return await positionRepository.findById(await positionRepository.insert(d));
  } catch (e) { return dup(e); }
}

export async function update(id, body) {
  const cur = await getOrFail(id);
  const d = await parse(body, id);
  // Cuenta también a las personas inactivas: quedarían con un cargo de otra área
  if (d.areaId !== cur.area_id && (await userRepository.countInPosition(cur.id))) {
    throw new HttpError(409, 'No puedes cambiar de área un cargo que tiene personas asignadas (incluidas las inactivas)');
  }
  try {
    await positionRepository.update(id, d);
  } catch (e) { dup(e); }
  return positionRepository.findById(id);
}

export async function remove(id) {
  const cur = await getOrFail(id);
  if (await userRepository.countInPosition(cur.id)) throw new HttpError(409, 'No se puede eliminar: el cargo tiene personas asignadas (incluidas las inactivas)');
  if (await fileRepository.positionHasDocuments(cur.id)) throw new HttpError(409, 'No se puede eliminar: su carpeta del repositorio tiene documentos');
  await positionRepository.remove(cur.id);
}
