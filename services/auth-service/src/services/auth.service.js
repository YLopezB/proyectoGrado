import bcrypt from 'bcryptjs';
import { HttpError } from '../../../shared/errors.js';
import { sign, passwordStamp, adminPasswordVersion, safeEqual } from '../../../shared/auth.js';
import * as userRepository from '../repositories/user.repository.js';
import * as adminAccountRepository from '../repositories/adminAccount.repository.js';
import { validatePassword } from '../helpers/password.helper.js';
import { adminUser, publicUser } from '../helpers/user.mapper.js';

const DUMMY_HASH = bcrypt.hashSync('dummy-password', 10); // evita diferencias de tiempo si el usuario no existe
const adminUsername = () => process.env.ADMIN_USER;

// passwordHash: el hash vigente de la persona (su huella invalida las sesiones al cambiar la contraseña)
const tokenFor = (u, passwordHash) => sign({ sub: String(u.id), role: u.role, name: u.name, mcp: !!u.mustChange, ps: passwordStamp(passwordHash) });
const adminTokenFor = async (u) => sign({ sub: 'admin', role: 'admin', name: u.name, pv: await adminPasswordVersion() });

// Contraseña del administrador: la guardada en la base de datos (si la cambió desde la plataforma)
// o, si no hay ninguna, ADMIN_PASSWORD del .env.
async function checkAdminPassword(password) {
  const hash = await adminAccountRepository.findPasswordHash();
  if (hash) return bcrypt.compare(password, hash);
  await bcrypt.compare(password, DUMMY_HASH); // tiempo de respuesta similar en ambos casos
  return safeEqual(password, process.env.ADMIN_PASSWORD);
}

export async function login({ identifier, password }) {
  if (typeof identifier !== 'string' || typeof password !== 'string' || !identifier.trim() || !password) {
    throw new HttpError(400, 'Usuario y contraseña son obligatorios');
  }
  const id = identifier.trim();

  // Administrador: usuario del .env; contraseña de la base de datos o, en su defecto, del .env
  if (id.toLowerCase() === adminUsername().toLowerCase()) {
    if (!(await checkAdminPassword(password))) throw new HttpError(401, 'Credenciales inválidas');
    const user = adminUser();
    return { token: await adminTokenFor(user), user };
  }

  // Persona: usuario (nombre de usuario) o número de documento
  const u = await userRepository.findByIdentifier(id);
  const ok = await bcrypt.compare(password, u ? u.password_hash : DUMMY_HASH);
  if (!u || !ok) throw new HttpError(401, 'Credenciales inválidas');
  if (!u.active) throw new HttpError(403, 'Tu usuario está desactivado. Contacta al administrador.');
  const user = publicUser(u);
  return { token: tokenFor(user, u.password_hash), user };
}

export async function currentUser(reqUser) {
  if (reqUser.role === 'admin') return adminUser();
  return publicUser(await userRepository.findById(reqUser.id));
}

export async function changePassword(reqUser, { currentPassword, newPassword }) {
  if (typeof currentPassword !== 'string' || typeof newPassword !== 'string') {
    throw new HttpError(400, 'Contraseña actual y nueva son obligatorias');
  }

  // Administrador: se guarda el hash en admin_account (tiene prioridad sobre ADMIN_PASSWORD del .env).
  // El token nuevo lleva la nueva versión, así que las demás sesiones del administrador se cierran.
  if (reqUser.role === 'admin') {
    if (!(await checkAdminPassword(currentPassword))) throw new HttpError(400, 'La contraseña actual es incorrecta');
    const problem = validatePassword(newPassword, { current: currentPassword, username: adminUsername() });
    if (problem) throw new HttpError(400, problem);
    await adminAccountRepository.savePasswordHash(await bcrypt.hash(newPassword, 10));
    const user = adminUser();
    return { token: await adminTokenFor(user), user };
  }

  const u = await userRepository.findRawById(reqUser.id);
  if (!(await bcrypt.compare(currentPassword, u.password_hash))) throw new HttpError(400, 'La contraseña actual es incorrecta');
  const problem = validatePassword(newPassword, { current: currentPassword, document: u.document });
  if (problem) throw new HttpError(400, problem);

  const hash = await bcrypt.hash(newPassword, 10);
  await userRepository.updatePassword(u.id, hash);
  const user = publicUser(await userRepository.findById(u.id));
  return { token: tokenFor(user, hash), user }; // la sesión que cambió la contraseña sigue abierta; las demás no
}
