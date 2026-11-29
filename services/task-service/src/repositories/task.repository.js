import { query } from '../../../shared/db.js';

const SELECT = `SELECT t.id, t.title, t.description, t.kind, t.status, to_char(t.due_date,'YYYY-MM-DD') AS due_date,
    t.created_at, t.completed_at, t.completion_note, t.creator_id, t.creator_name, t.assignee_id,
    asg.name AS assignee_name, asg.photo_file_id AS assignee_photo,
    t.file_id, f.original_name AS file_name, f.size AS file_size,
    t.completion_file_id, cf.original_name AS completion_file_name, cf.size AS completion_file_size
  FROM tasks t
  JOIN users asg ON asg.id = t.assignee_id
  LEFT JOIN files f ON f.id = t.file_id
  LEFT JOIN files cf ON cf.id = t.completion_file_id`;

// scope=mine: tareas que recibí · scope=assigned: tareas que yo creé para OTRAS personas  ($1 = id de la persona)
const SCOPE = {
  mine: 't.assignee_id = $1',
  assigned: 't.creator_id = $1 AND t.assignee_id <> $1',
};

// Los tamaños (BIGINT) llegan como texto desde pg
const shape = (r) => ({
  ...r,
  file_size: r.file_size == null ? null : Number(r.file_size),
  completion_file_size: r.completion_file_size == null ? null : Number(r.completion_file_size),
});

export async function findById(id) {
  const r = (await query(`${SELECT} WHERE t.id = $1`, [id])).rows[0];
  return r && shape(r);
}

export const stats = async (scope, userId) => (await query(
  `SELECT COUNT(*) FILTER (WHERE t.status = 'pending')::int AS pending,
          COUNT(*) FILTER (WHERE t.status = 'done')::int AS done,
          COUNT(*) FILTER (WHERE t.status = 'pending' AND t.due_date < CURRENT_DATE)::int AS overdue
   FROM tasks t WHERE ${SCOPE[scope]}`, [userId])).rows[0];

export const assignedPeople = async (userId) => (await query(
  `SELECT DISTINCT u.id, u.name FROM tasks t JOIN users u ON u.id = t.assignee_id
   WHERE ${SCOPE.assigned} ORDER BY u.name`, [userId])).rows;

export const notifications = async (userId) => (await query(
  `SELECT * FROM (
     (${SELECT} WHERE t.assignee_id = $1 AND t.status = 'pending' AND t.creator_id IS DISTINCT FROM $1
        AND t.created_at > now() - interval '14 days')
     UNION ALL
     (${SELECT} WHERE ${SCOPE.assigned} AND t.status = 'done'
        AND t.completed_at > now() - interval '14 days')
   ) n ORDER BY COALESCE(n.completed_at, n.created_at) DESC LIMIT 15`, [userId])).rows.map(shape);

// filtros ya validados: { userId, scope, status, assignee, q, kind, date, month }
export async function list({ userId, scope, status, assignee, q, kind, date, month }) {
  const params = [userId, status];
  const conds = [`(${SCOPE[scope]})`, 't.status = $2'];
  if (assignee != null) { params.push(assignee); conds.push(`t.assignee_id = $${params.length}`); }
  if (q != null) {
    params.push(`%${q}%`);
    const n = `$${params.length}`;
    conds.push(`(t.title ILIKE ${n} OR t.description ILIKE ${n}${scope === 'assigned' ? ` OR asg.name ILIKE ${n}` : ''})`);
  }
  if (kind) { params.push(kind); conds.push(`t.kind = $${params.length}`); }
  const dateCol = status === 'done' ? 't.completed_at::date' : 't.due_date';
  if (date) { params.push(date); conds.push(`${dateCol} = $${params.length}`); }
  if (month) {
    params.push(`${month}-01`);
    conds.push(`date_trunc('month', ${dateCol}) = date_trunc('month', $${params.length}::date)`);
  }
  const order = status === 'done' ? 't.completed_at DESC' : 't.due_date NULLS LAST, t.created_at DESC';
  return (await query(`${SELECT} WHERE ${conds.join(' AND ')} ORDER BY ${order} LIMIT 500`, params)).rows.map(shape);
}

export const insert = async (t) => (await query(
  `INSERT INTO tasks (title, description, creator_id, creator_name, assignee_id, kind, due_date, file_id)
   VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id`,
  [t.title, t.description, t.creatorId, t.creatorName, t.assigneeId, t.kind, t.dueDate, t.fileId])).rows[0].id;

export const markDone = (id, { note, fileId }) =>
  query(`UPDATE tasks SET status = 'done', completion_note = $1, completion_file_id = $2, completed_at = now() WHERE id = $3`,
    [note, fileId, id]);

export const remove = (id) => query('DELETE FROM tasks WHERE id = $1', [id]);
