import { HttpError } from '../../../shared/errors.js';
import * as taskRepository from '../repositories/task.repository.js';
import * as userRepository from '../repositories/user.repository.js';
import * as fileRepository from '../repositories/file.repository.js';
import { KINDS, SUPERVISOR_LEVELS, isIsoDate, isIsoMonth, scopeOf } from '../helpers/task.helper.js';

export async function stats(user, scope) {
  const result = await taskRepository.stats(scope, user.id);
  if (scope === 'assigned') result.people = await taskRepository.assignedPeople(user.id);
  return result;
}

//  type 'new'  -> tareas que otras personas me asignaron y siguen pendientes
//  type 'done' -> tareas que yo asigné y la otra persona ya realizó
export async function notifications(user) {
  const rows = await taskRepository.notifications(user.id);
  return rows.map((r) => ({ ...r, type: r.status === 'done' ? 'done' : 'new' }));
}

export function list(user, q) {
  const scope = scopeOf(q.scope);
  return taskRepository.list({
    userId: user.id,
    scope,
    status: q.status === 'done' ? 'done' : 'pending',
    assignee: scope === 'assigned' && /^\d+$/.test(q.assignee || '') ? Number(q.assignee) : null,
    q: q.q ? String(q.q).trim() : null,
    kind: KINDS.includes(q.kind) ? q.kind : null,
    date: isIsoDate(q.date || '') ? q.date : null,
    month: isIsoMonth(q.month || '') ? q.month : null,
  });
}

async function validFile(fileId, userId) {
  if (fileId === undefined || fileId === null || fileId === '') return null;
  const id = await fileRepository.findTaskFileId(String(fileId), userId);
  if (!id) throw new HttpError(400, 'El archivo adjunto no es válido');
  return id;
}

// ¿Quien crea la tarea tiene autoridad sobre quien la recibe?  -> "asignada"; si no -> "solicitud"
async function kindFor(creator, assignee) {
  if (creator.id === assignee.id) return 'autoasignada';
  const me = await userRepository.findHierarchy(creator.id);
  const supervisor = SUPERVISOR_LEVELS.includes(me.level);
  if (supervisor && me.area_id && (await userRepository.isAreaWithin(assignee.area_id, me.area_id))) return 'asignada';
  // cargo al que reporta directamente la persona
  if (me.position_id && (await userRepository.positionReportsTo(assignee.position_id, me.position_id))) return 'asignada';
  return 'solicitud';
}

export async function create(user, b) {
  const title = String(b.title ?? '').trim();
  if (!title || title.length > 200) throw new HttpError(400, 'El título es obligatorio (máx. 200 caracteres)');
  const description = String(b.description ?? '').trim();
  if (!description) throw new HttpError(400, 'La descripción es obligatoria');
  if (!isIsoDate(b.due_date || '') || Number.isNaN(Date.parse(b.due_date))) throw new HttpError(400, 'La fecha de entrega es obligatoria');
  const assigneeId = Number(b.assignee_id ?? user.id);
  const assignee = await userRepository.findActive(assigneeId);
  if (!assignee) throw new HttpError(400, 'La persona destinataria no existe o está inactiva');
  // Sin el permiso de tareas no podría ver la tarea (todas las rutas lo exigen)
  if (!assignee.permissions?.includes('tasks')) throw new HttpError(400, 'La persona destinataria no tiene habilitada la gestión de tareas');
  const fileId = await validFile(b.file_id, user.id);
  const kind = await kindFor(user, assignee);
  const id = await taskRepository.insert({
    title, description, creatorId: user.id, creatorName: user.name, assigneeId, kind, dueDate: b.due_date, fileId,
  });
  return taskRepository.findById(id);
}

export async function complete(user, id, b) {
  const t = await taskRepository.findById(id);
  if (!t || t.assignee_id !== user.id) throw new HttpError(404, 'Tarea no encontrada');
  if (t.status === 'done') throw new HttpError(409, 'La tarea ya fue realizada');
  const note = String(b.note ?? '').trim().slice(0, 2000);
  const fileId = await validFile(b.file_id, user.id);
  await taskRepository.markDone(t.id, { note: note || null, fileId });
  return taskRepository.findById(t.id);
}

export async function remove(user, id) {
  const t = await taskRepository.findById(id);
  if (!t || (t.creator_id !== user.id && t.assignee_id !== user.id)) throw new HttpError(404, 'Tarea no encontrada');
  if (t.status === 'done') throw new HttpError(409, 'No se puede eliminar una tarea ya realizada');
  if (t.creator_id !== user.id) throw new HttpError(403, 'Solo quien creó la tarea puede eliminarla');
  await taskRepository.remove(t.id);
}
