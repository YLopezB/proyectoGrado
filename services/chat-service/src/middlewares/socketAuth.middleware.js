import jwt from 'jsonwebtoken';
import * as userRepository from '../repositories/user.repository.js';

// Autenticación del socket con el mismo JWT del resto del sistema
export async function socketAuth(socket, next) {
  try {
    const p = jwt.verify(socket.handshake.auth?.token || '', process.env.JWT_SECRET);
    if (p.mcp) return next(new Error('PASSWORD_CHANGE_REQUIRED'));
    if (p.role !== 'admin' && !(await userRepository.isActive(Number(p.sub)))) return next(new Error('UNAUTHORIZED'));
    socket.data.user = { key: p.sub, role: p.role, name: p.name };
    next();
  } catch {
    next(new Error('UNAUTHORIZED'));
  }
}
