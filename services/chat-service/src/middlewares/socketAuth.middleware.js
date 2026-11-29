import jwt from 'jsonwebtoken';
import { passwordStamp } from '../../../shared/auth.js';
import * as userRepository from '../repositories/user.repository.js';

// Autenticación del socket con el mismo JWT del resto del sistema
export async function socketAuth(socket, next) {
  try {
    const p = jwt.verify(socket.handshake.auth?.token || '', process.env.JWT_SECRET);
    if (p.mcp) return next(new Error('PASSWORD_CHANGE_REQUIRED'));
    if (p.role !== 'admin') {
      // Mismo criterio que el API: persona activa y token emitido con su contraseña vigente
      const u = await userRepository.findAuth(Number(p.sub));
      if (!u?.active || p.ps !== passwordStamp(u.password_hash)) return next(new Error('UNAUTHORIZED'));
    }
    socket.data.user = { key: p.sub, role: p.role, name: p.name };
    next();
  } catch {
    next(new Error('UNAUTHORIZED'));
  }
}
