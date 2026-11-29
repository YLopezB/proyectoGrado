import { createApp, finish, requireEnv } from '../../shared/app.js';
import { waitForDb } from '../../shared/db.js';
import authRoutes from './routes/auth.routes.js';
import * as adminAccountRepository from './repositories/adminAccount.repository.js';

requireEnv('POSTGRES_DB', 'POSTGRES_USER', 'POSTGRES_PASSWORD', 'JWT_SECRET', 'ADMIN_USER', 'ADMIN_PASSWORD');

const app = createApp('auth-service');
app.use('/api/auth', authRoutes);
finish(app);

const PORT = process.env.PORT || 4001;

waitForDb()
  .then(adminAccountRepository.ensureTable)
  .then(() => app.listen(PORT, () => console.log(`[auth-service] escuchando en :${PORT}`)))
  .catch((e) => { console.error(e.message); process.exit(1); });
