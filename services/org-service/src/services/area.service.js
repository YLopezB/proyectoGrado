import { HttpError } from '../../../shared/errors.js';
import * as areaRepository from '../repositories/area.repository.js';
import * as userRepository from '../repositories/user.repository.js';
import * as fileRepository from '../repositories/file.repository.js';
import * as postRepository from '../repositories/post.repository.js';
import { isBlank } from '../helpers/validators.helper.js';

const notFound = () => new HttpError(404, 'Área no encontrada');
const dup = (e) => { if (e.code === '23505') throw new HttpError(409, 'Ya existe un área con ese nombre'); throw e; };

// existing: el área que se edita (null al crear)
async function parse(b, existing) {
  const id = existing?.id ?? null;
  const name = String(b.name ?? '').trim();
  if (!name || name.length > 120) throw new HttpError(400, 'El nombre del área es obligatorio (máx. 120 caracteres)');
  const description = String(b.description ?? '').trim();
  if (!description) throw new HttpError(400, 'La descripción es obligatoria');

  // "Depende de": vacío / null = área de nivel superior
  let parentId = null;
  if (!isBlank(b.parent_id)) {
    parentId = Number(b.parent_id);
    if (!Number.isInteger(parentId) || !(await areaRepository.findById(parentId))) throw new HttpError(400, 'El área de la que depende no existe');
    // evita ciclos: el padre no puede ser el área misma ni uno de sus descendientes
    if (id && (await areaRepository.isWithin(parentId, id))) {
      throw new HttpError(400, 'Un área no puede depender de sí misma ni de una de sus subáreas');
    }
  }

  let leaderId = null;
  if (!isBlank(b.leader_id)) {
    leaderId = Number(b.leader_id);
    const leader = await userRepository.findActive(leaderId);
    if (!leader) {
      // El formulario reenvía al responsable actual; si esa persona fue desactivada, se quita
      // en lugar de impedir que se edite el área.
      if (leaderId === existing?.leader_id) leaderId = null;
      else throw new HttpError(400, 'La persona responsable no existe');
    } else if (!id || leader.area_id !== id) {
      throw new HttpError(400, 'La persona responsable debe ser integrante del área');
    }
  }
  return { name, description, parentId, leaderId, active: b.active === undefined ? true : !!b.active };
}

export const list = (q) => areaRepository.list(q);

export async function getOrFail(id) {
  const a = await areaRepository.findById(id);
  if (!a) throw notFound();
  return a;
}

export async function create(body) {
  const d = await parse(body, null);
  try {
    return await areaRepository.findById(await areaRepository.insert(d));
  } catch (e) { return dup(e); }
}

export async function update(id, body) {
  const cur = await getOrFail(id);
  const d = await parse(body, cur);
  try {
    await areaRepository.update(id, d);
  } catch (e) { dup(e); }
  return areaRepository.findById(id);
}

export async function remove(id) {
  const a = await getOrFail(id);
  // Cuenta también a las personas inactivas: si no, quedarían sin área ni cargo
  if (await userRepository.countInArea(a.id)) throw new HttpError(409, 'No se puede eliminar: el área tiene personas asignadas (incluidas las inactivas)');
  if (a.subareas) throw new HttpError(409, 'No se puede eliminar: el área tiene subáreas');
  if (await fileRepository.areaHasDocuments(a.id)) throw new HttpError(409, 'No se puede eliminar: su carpeta del repositorio tiene documentos');
  // La base de datos borraría en cascada las publicaciones dirigidas al área
  if (await postRepository.existsForArea(a.id)) throw new HttpError(409, 'No se puede eliminar: hay publicaciones dirigidas a esta área');
  await areaRepository.remove(a.id);
}
