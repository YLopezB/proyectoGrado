import * as orgRepository from '../repositories/org.repository.js';
import * as fileRepository from '../repositories/file.repository.js';

// Árbol empresa -> áreas (y subáreas) -> cargos, con el nº de documentos de cada carpeta
export async function tree() {
  const [areas, positions, counts, companyName] = await Promise.all([
    orgRepository.areas(),
    orgRepository.positions(),
    fileRepository.repoCountsByFolder(),
    orgRepository.companyName(),
  ]);
  const direct = new Map(counts.map((c) => [`${c.folder_kind || 'root'}:${c.folder_id || 0}`, c.n]));
  const own = (kind, id) => direct.get(`${kind}:${id}`) || 0;

  const posByArea = new Map();
  positions.forEach((p) => { (posByArea.get(p.area_id) || posByArea.set(p.area_id, []).get(p.area_id)).push(p); });
  const kidsByParent = new Map();
  areas.forEach((a) => { (kidsByParent.get(a.parent_id || 0) || kidsByParent.set(a.parent_id || 0, []).get(a.parent_id || 0)).push(a); });

  const seen = new Set();
  const buildArea = (a) => {
    seen.add(a.id);
    const children = [
      ...(kidsByParent.get(a.id) || []).filter((c) => !seen.has(c.id)).map(buildArea),
      ...(posByArea.get(a.id) || []).map((p) => ({ kind: 'position', id: p.id, name: p.name, count: own('position', p.id), children: [] })),
    ];
    return { kind: 'area', id: a.id, name: a.name, count: own('area', a.id) + children.reduce((s, c) => s + c.count, 0), children };
  };
  const top = (kidsByParent.get(0) || []).map(buildArea);
  const total = await fileRepository.countRepo();
  return {
    kind: 'company', id: null, count: total,
    name: companyName || process.env.COMPANY_NAME || 'Nombre empresa',
    children: top,
  };
}
