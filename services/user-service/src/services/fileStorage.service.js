// Comunicación con repository-service (endpoints /internal, no expuestos por el gateway)
import { HttpError } from '../../../shared/errors.js';

const REPOSITORY_URL = process.env.REPOSITORY_URL || 'http://repository-service:4004';

// Elimina la foto y los adjuntos de tareas de una persona
export async function deleteUserFiles(userId) {
  try {
    const r = await fetch(`${REPOSITORY_URL}/internal/users/${userId}/files`, {
      method: 'DELETE',
      headers: { 'x-internal-key': process.env.INTERNAL_API_KEY },
    });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
  } catch (e) {
    console.error('[user-service] no se pudieron borrar los archivos:', e.message);
    throw new HttpError(502, 'No se pudieron eliminar los archivos de la persona. Inténtalo de nuevo.');
  }
}
