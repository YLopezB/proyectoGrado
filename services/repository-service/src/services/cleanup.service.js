import * as fileRepository from '../repositories/file.repository.js';
import { ORPHAN_GRACE_HOURS } from '../helpers/storage.helper.js';
import { diskPath, rmQuiet } from '../helpers/file.helper.js';

const INTERVAL_MS = 60 * 60 * 1000; // cada hora

// Portadas de publicaciones borradas o reemplazadas y adjuntos de tareas que no se llegaron a crear:
// ocupaban disco y la cuota de la persona para siempre.
export async function removeOrphanFiles() {
  const rows = await fileRepository.deleteOrphans(ORPHAN_GRACE_HOURS);
  await Promise.all(rows.map((f) => rmQuiet(diskPath(f))));
  if (rows.length) console.log(`[cleanup] ${rows.length} archivo(s) sin usar eliminado(s)`);
  return rows.length;
}

export function startOrphanCleanup() {
  const run = () => removeOrphanFiles().catch((e) => console.error('[cleanup] error:', e.message));
  run();
  setInterval(run, INTERVAL_MS).unref();
}
