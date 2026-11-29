import http from 'http';
import { Server } from 'socket.io';
import { createApp, finish, requireEnv } from '../../shared/app.js';
import { waitForDb } from '../../shared/db.js';
import chatRoutes from './routes/chat.routes.js';
import { socketAuth } from './middlewares/socketAuth.middleware.js';
import { registerChatSocket } from './controllers/socket.controller.js';

requireEnv('POSTGRES_DB', 'POSTGRES_USER', 'POSTGRES_PASSWORD', 'JWT_SECRET');

const app = createApp('chat-service');
app.use('/api/chat', chatRoutes);
finish(app);

const server = http.createServer(app);
const io = new Server(server, { path: '/socket.io', maxHttpBufferSize: 1e5 });
io.use(socketAuth);
registerChatSocket(io);

const PORT = process.env.PORT || 4005;
waitForDb()
  .then(() => server.listen(PORT, () => console.log(`[chat-service] escuchando en :${PORT}`)))
  .catch((e) => { console.error(e.message); process.exit(1); });
