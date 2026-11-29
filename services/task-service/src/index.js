import { createApp, finish, requireEnv } from '../../shared/app.js';
import { waitForDb } from '../../shared/db.js';
import taskRoutes from './routes/task.routes.js';

requireEnv('POSTGRES_DB', 'POSTGRES_USER', 'POSTGRES_PASSWORD', 'JWT_SECRET');

const app = createApp('task-service');
app.use('/api/tasks', taskRoutes);
finish(app);

const PORT = process.env.PORT || 4003;
waitForDb()
  .then(() => app.listen(PORT, () => console.log(`[task-service] escuchando en :${PORT}`)))
  .catch((e) => { console.error(e.message); process.exit(1); });
