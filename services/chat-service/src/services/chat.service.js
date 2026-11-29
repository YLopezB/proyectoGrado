import { HttpError } from '../../../shared/errors.js';
import * as messageRepository from '../repositories/message.repository.js';
import * as userRepository from '../repositories/user.repository.js';
import { peerKey } from '../helpers/validators.helper.js';

export const conversations = (me) => messageRepository.conversations(me);

export const messages = (me, peer, limit) => messageRepository.between(me, peerKey(peer), limit);

export const markRead = (me, peer) => messageRepository.markRead(me, peerKey(peer));

// Valida y guarda un mensaje directo; los errores de validación son HttpError
export async function sendMessage(me, payload) {
  const content = String(payload?.content ?? '').trim();
  const to = payload?.to ? String(payload.to) : null;
  if (!content || content.length > 2000) throw new HttpError(400, 'Mensaje vacío o demasiado largo (máx. 2000)');
  if (me.role === 'admin') throw new HttpError(403, 'El administrador no participa en el chat');
  if (!to || !/^\d+$/.test(to)) throw new HttpError(400, 'Destinatario no válido');
  if (to === me.key) throw new HttpError(400, 'No puedes escribirte a ti mismo');
  if (!(await userRepository.isActive(Number(to)))) throw new HttpError(400, 'Destinatario no válido');
  return messageRepository.insert({ senderKey: me.key, senderName: me.name, recipientKey: to, content });
}
