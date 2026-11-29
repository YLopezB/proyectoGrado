import { query } from '../../../shared/db.js';

export const conversations = async (me) => (await query(
  `WITH m AS (
     SELECT CASE WHEN sender_key = $1 THEN recipient_key ELSE sender_key END AS peer, id, sender_key, content, created_at
     FROM chat_messages WHERE recipient_key IS NOT NULL AND (sender_key = $1 OR recipient_key = $1)
   ), last AS (SELECT DISTINCT ON (peer) peer, id, sender_key, content, created_at FROM m ORDER BY peer, id DESC)
   SELECT l.peer AS key, u.name, u.photo_file_id, u.position_id, p.name AS position_name,
          l.content AS last_content, l.sender_key AS last_sender, l.created_at AS last_at, l.id AS last_id,
          (SELECT COUNT(*)::int FROM m WHERE m.peer = l.peer AND m.sender_key = l.peer
             AND m.id > COALESCE((SELECT last_id FROM chat_reads r WHERE r.user_key = $1 AND r.peer_key = l.peer), 0)) AS unread
   FROM last l JOIN users u ON u.id = l.peer::int LEFT JOIN positions p ON p.id = u.position_id
   ORDER BY l.id DESC LIMIT 50`, [me])).rows;

// Últimos `limit` mensajes entre dos personas, en orden cronológico
export const between = async (me, peer, limit) => (await query(
  `SELECT * FROM (SELECT id, sender_key, sender_name, recipient_key, content, created_at
     FROM chat_messages
     WHERE (sender_key = $1 AND recipient_key = $2) OR (sender_key = $2 AND recipient_key = $1)
     ORDER BY id DESC LIMIT $3) t ORDER BY id`, [me, peer, limit])).rows;

// Los casts evitan "inconsistent types deduced for parameter" (VALUES deduce varchar y la subconsulta text)
export const markRead = (me, peer) => query(
  `INSERT INTO chat_reads (user_key, peer_key, last_id)
   VALUES ($1::varchar, $2::varchar, COALESCE((SELECT MAX(id) FROM chat_messages WHERE sender_key = $2 AND recipient_key = $1), 0))
   ON CONFLICT (user_key, peer_key) DO UPDATE SET last_id = EXCLUDED.last_id`, [me, peer]);

export const insert = async (m) => (await query(
  `INSERT INTO chat_messages (sender_key, sender_name, recipient_key, content)
   VALUES ($1,$2,$3,$4) RETURNING id, sender_key, sender_name, recipient_key, content, created_at`,
  [m.senderKey, m.senderName, m.recipientKey, m.content])).rows[0];
