import { HttpError } from '../../../shared/errors.js';
import { can } from '../../../shared/auth.js';
import * as postRepository from '../repositories/post.repository.js';
import * as commentRepository from '../repositories/comment.repository.js';
import * as areaRepository from '../repositories/area.repository.js';
import * as fileRepository from '../repositories/file.repository.js';

export async function authorArea(user) {
  if (!user.areaId) return '';
  return (await areaRepository.findName(user.areaId)) || '';
}

// Publicaciones visibles: las de toda la empresa y las dirigidas al área de la persona
// (el administrador y quien tiene permiso "posts" ven todo)
async function loadPosts(user, { id, limit = 20, before } = {}) {
  const posts = await postRepository.findVisible({
    userKey: user.key,
    id,
    before,
    limit,
    areaId: user.role === 'admin' || can(user, 'posts') ? null : user.areaId || 0,
  });
  if (!posts.length) return [];
  const ids = posts.map((p) => p.id);
  const comments = await commentRepository.findByPosts(ids, user.key);
  const byPost = new Map(ids.map((i) => [i, []]));
  comments.forEach((c) => byPost.get(c.post_id).push(c));
  return posts.map((p) => ({ ...p, comments: byPost.get(p.id) }));
}

export async function findVisibleOrFail(user, id) {
  const p = (await loadPosts(user, { id: Number(id) }))[0];
  if (!p) throw new HttpError(404, 'Publicación no encontrada');
  return p;
}

async function parse(b) {
  const title = String(b.title ?? '').trim();
  if (!title || title.length > 200) throw new HttpError(400, 'El título es obligatorio (máx. 200 caracteres)');
  const body = String(b.body ?? '').trim();
  if (!body) throw new HttpError(400, 'La descripción de la publicación es obligatoria');
  if (body.length > 10000) throw new HttpError(400, 'La descripción es demasiado larga');
  const coverAlt = String(b.cover_alt ?? '').trim().slice(0, 240);
  const cover = String(b.cover_file_id ?? '');
  if (!(await fileRepository.isPostCover(cover))) throw new HttpError(400, 'La imagen de portada es obligatoria');
  let audience = null;
  if (b.audience_area_id !== undefined && b.audience_area_id !== null && b.audience_area_id !== '' && b.audience_area_id !== 'all') {
    audience = Number(b.audience_area_id);
    if (!(await areaRepository.exists(audience))) throw new HttpError(400, 'El área de la audiencia no existe');
  }
  return { title, body, cover, coverAlt, audience };
}

export const list = (user, { limit, before }) => loadPosts(user, { limit, before });

export async function create(user, body) {
  const d = await parse(body);
  const id = await postRepository.insert({
    ...d, authorId: user.id, authorName: user.name, authorArea: await authorArea(user),
  });
  return (await loadPosts(user, { id }))[0];
}

export async function update(user, id, body) {
  if (!(await postRepository.exists(id))) throw new HttpError(404, 'Publicación no encontrada');
  const d = await parse(body);
  await postRepository.update(id, d);
  return (await loadPosts(user, { id: Number(id) }))[0];
}

export async function remove(id) {
  if (!(await postRepository.remove(id))) throw new HttpError(404, 'Publicación no encontrada');
}

export async function toggleLike(user, id) {
  const p = await findVisibleOrFail(user, id);
  if (p.liked) await postRepository.removeLike(p.id, user.key);
  else await postRepository.addLike(p.id, user.key);
  return { liked: !p.liked, likes: await postRepository.countLikes(p.id) };
}
