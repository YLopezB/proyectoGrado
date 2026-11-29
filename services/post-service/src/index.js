import { createApp, finish, requireEnv } from '../../shared/app.js';
import { waitForDb } from '../../shared/db.js';
import postRoutes from './routes/post.routes.js';

requireEnv('POSTGRES_DB', 'POSTGRES_USER', 'POSTGRES_PASSWORD', 'JWT_SECRET');

const app = createApp('post-service');
app.use('/api/posts', postRoutes);
finish(app);

const PORT = process.env.PORT || 4007;
waitForDb()
  .then(() => app.listen(PORT, () => console.log(`[post-service] escuchando en :${PORT}`)))
  .catch((e) => { console.error(e.message); process.exit(1); });
