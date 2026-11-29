import { query } from '../../../shared/db.js';

// Documentos del repositorio en la carpeta del área o en las de sus cargos
export const areaHasDocuments = async (areaId) => (await query(
  `SELECT 1 FROM files WHERE context = 'repo' AND ((folder_kind='area' AND folder_id = $1)
     OR (folder_kind='position' AND folder_id IN (SELECT id FROM positions WHERE area_id = $1))) LIMIT 1`, [areaId])).rowCount > 0;

export const positionHasDocuments = async (positionId) => (await query(
  "SELECT 1 FROM files WHERE context = 'repo' AND folder_kind = 'position' AND folder_id = $1 LIMIT 1", [positionId])).rowCount > 0;
