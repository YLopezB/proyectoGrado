import { query } from '../../../shared/db.js';

export const findByPosts = async (postIds, userKey) => (await query(
  `SELECT c.id, c.post_id, c.author_key, c.author_name, c.author_area, c.body, c.created_at,
          (SELECT COUNT(*)::int FROM comment_likes l WHERE l.comment_id = c.id) AS likes,
          EXISTS (SELECT 1 FROM comment_likes l WHERE l.comment_id = c.id AND l.user_key = $2) AS liked
   FROM post_comments c WHERE c.post_id = ANY($1::int[]) ORDER BY c.id`, [postIds, userKey])).rows;

export const findById = async (id) =>
  (await query('SELECT id, post_id, author_key FROM post_comments WHERE id = $1', [id])).rows[0];

export const insert = async (c) => (await query(
  `INSERT INTO post_comments (post_id, author_key, author_name, author_area, body) VALUES ($1,$2,$3,$4,$5)
   RETURNING id, post_id, author_key, author_name, author_area, body, created_at, 0 AS likes, FALSE AS liked`,
  [c.postId, c.authorKey, c.authorName, c.authorArea, c.body])).rows[0];

export const remove = (id) => query('DELETE FROM post_comments WHERE id = $1', [id]);

// true si la persona ya le había dado "me gusta" (y se quitó)
export const removeLike = async (commentId, userKey) =>
  (await query('DELETE FROM comment_likes WHERE comment_id = $1 AND user_key = $2', [commentId, userKey])).rowCount > 0;

export const addLike = (commentId, userKey) =>
  query('INSERT INTO comment_likes (comment_id, user_key) VALUES ($1,$2)', [commentId, userKey]);

export const countLikes = async (commentId) =>
  (await query('SELECT COUNT(*)::int AS n FROM comment_likes WHERE comment_id = $1', [commentId])).rows[0].n;
