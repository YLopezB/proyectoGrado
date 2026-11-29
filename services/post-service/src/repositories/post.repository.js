import { query } from '../../../shared/db.js';

// areaId = null -> sin restricción de audiencia; número -> solo toda la empresa o esa área
export async function findVisible({ userKey, id, before, limit, areaId }) {
  const params = [userKey];
  const conds = [];
  if (id) { params.push(id); conds.push(`p.id = $${params.length}`); }
  if (before) { params.push(Number(before)); conds.push(`p.id < $${params.length}`); }
  if (areaId == null) conds.push('TRUE');
  else { params.push(areaId); conds.push(`(p.audience_area_id IS NULL OR p.audience_area_id = $${params.length})`); }
  params.push(limit);
  return (await query(
    `SELECT p.id, p.title, p.body, p.cover_file_id, p.cover_alt, p.audience_area_id, p.author_id, p.author_name, p.author_area,
            p.created_at, a.name AS audience_area_name,
            (SELECT COUNT(*)::int FROM post_likes l WHERE l.post_id = p.id) AS likes,
            EXISTS (SELECT 1 FROM post_likes l WHERE l.post_id = p.id AND l.user_key = $1) AS liked
     FROM posts p LEFT JOIN areas a ON a.id = p.audience_area_id
     WHERE ${conds.join(' AND ')} ORDER BY p.created_at DESC, p.id DESC LIMIT $${params.length}`, params)).rows;
}

export const exists = async (id) => (await query('SELECT * FROM posts WHERE id = $1', [id])).rowCount > 0;

export const insert = async (d) => (await query(
  `INSERT INTO posts (title, body, cover_file_id, cover_alt, audience_area_id, author_id, author_name, author_area)
   VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id`,
  [d.title, d.body, d.cover, d.coverAlt, d.audience, d.authorId, d.authorName, d.authorArea])).rows[0].id;

export const update = (id, d) =>
  query('UPDATE posts SET title=$1, body=$2, cover_file_id=$3, cover_alt=$4, audience_area_id=$5, updated_at=now() WHERE id=$6',
    [d.title, d.body, d.cover, d.coverAlt, d.audience, id]);

// true si existía
export const remove = async (id) => (await query('DELETE FROM posts WHERE id = $1', [id])).rowCount > 0;

export const addLike = (postId, userKey) =>
  query('INSERT INTO post_likes (post_id, user_key) VALUES ($1,$2) ON CONFLICT DO NOTHING', [postId, userKey]);

export const removeLike = (postId, userKey) =>
  query('DELETE FROM post_likes WHERE post_id = $1 AND user_key = $2', [postId, userKey]);

export const countLikes = async (postId) =>
  (await query('SELECT COUNT(*)::int AS n FROM post_likes WHERE post_id = $1', [postId])).rows[0].n;
