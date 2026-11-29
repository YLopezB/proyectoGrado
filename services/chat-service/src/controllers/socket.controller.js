import { HttpError } from '../../../shared/errors.js';
import * as chatService from '../services/chat.service.js';

const online = new Map(); // key -> nº de conexiones

export function registerChatSocket(io) {
  const broadcastPresence = () => io.emit('presence', [...online.keys()]);

  io.on('connection', (socket) => {
    const me = socket.data.user;
    socket.join(`u:${me.key}`);
    online.set(me.key, (online.get(me.key) || 0) + 1);
    broadcastPresence();

    // client -> server: { to: null | 'admin' | '<userId>', content }
    socket.on('message:send', async (payload, ack) => {
      const reply = typeof ack === 'function' ? ack : () => {};
      try {
        const msg = await chatService.sendMessage(me, payload);
        io.to(`u:${msg.recipient_key}`).to(`u:${me.key}`).emit('message:new', msg);
        reply({ ok: true });
      } catch (e) {
        if (e instanceof HttpError) return reply({ ok: false, error: e.message });
        console.error('[chat] error al enviar:', e.message);
        reply({ ok: false, error: 'No se pudo enviar el mensaje' });
      }
    });

    socket.on('disconnect', () => {
      const n = (online.get(me.key) || 1) - 1;
      if (n <= 0) online.delete(me.key); else online.set(me.key, n);
      broadcastPresence();
    });
  });
}
