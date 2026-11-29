import { HttpError } from '../../../shared/errors.js';
import { can } from '../../../shared/auth.js';
import * as commentRepository from '../repositories/comment.repository.js';
import { authorArea, findVisibleOrFail } from './post.service.js';

const notFound = () => new HttpError(404, 'Comentario no encontrado');

export async function create(user, postId, rawBody) {
  const p = await findVisibleOrFail(user, postId);
  const body = String(rawBody ?? '').trim();
  if (!body || body.length > 1000) throw new HttpError(400, 'El comentario no puede estar vacío (máx. 1000 caracteres)');
  return commentRepository.insert({
    postId: p.id, authorKey: user.key, authorName: user.name, authorArea: await authorArea(user), body,
  });
}

export async function remove(user, id) {
  const c = await commentRepository.findById(id);
  if (!c) throw notFound();
  if (c.author_key !== user.key && !can(user, 'posts')) throw new HttpError(403, 'No puedes borrar este comentario');
  await commentRepository.remove(id);
}

export async function toggleLike(user, id) {
  const c = await commentRepository.findById(id);
  if (!c) throw notFound();
  await findVisibleOrFail(user, c.post_id);
  const had = await commentRepository.removeLike(c.id, user.key);
  if (!had) await commentRepository.addLike(c.id, user.key);
  return { liked: !had, likes: await commentRepository.countLikes(c.id) };
}
