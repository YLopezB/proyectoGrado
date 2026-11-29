import { ALL_PERMS } from '../../../shared/auth.js';
import { LEVELS } from '../../../shared/people.js';

export const adminUser = () => ({
  id: 'admin', role: 'admin', name: 'Administrador', username: process.env.ADMIN_USER, document: process.env.ADMIN_USER,
  title: 'Administrador de sistema', perms: ALL_PERMS, level: 'administrador', levelLabel: 'Administrador',
  mustChange: false, photoFileId: null, areaId: null, area: null, position: null,
});

export const publicUser = (u) => ({
  id: u.id, role: 'user', name: u.name, username: u.username, document: u.document, email: u.email,
  title: [u.position_name, u.area_name].filter(Boolean).join(' · ') || 'Colaborador',
  level: u.level, levelLabel: LEVELS[u.level]?.label || u.level, perms: u.permissions || [],
  mustChange: u.must_change_password, photoFileId: u.photo_file_id,
  areaId: u.area_id, area: u.area_name, position: u.position_name,
});
