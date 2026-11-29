import { HttpError } from '../../../shared/errors.js';

// La otra persona de la conversación: su id (como texto)
export const peerKey = (key) => {
  if (!/^\d+$/.test(key)) throw new HttpError(400, 'Conversación inválida');
  return key;
};
