import fs from 'fs';
import { createApp, finish, requireEnv } from '../../shared/app.js';
import { waitForDb } from '../../shared/db.js';
import { FILES_DIR, TMP_DIR } from './helpers/storage.helper.js';
import fileRoutes from './routes/file.routes.js';
import internalRoutes from './routes/internal.routes.js';
import { startOrphanCleanup } from './services/cleanup.service.js';

requireEnv('POSTGRES_DB', 'POSTGRES_USER', 'POSTGRES_PASSWORD', 'JWT_SECRET', 'INTERNAL_API_KEY');

fs.mkdirSync(FILES_DIR, { recursive: true });
fs.mkdirSync(TMP_DIR, { recursive: true });

const app = createApp('repository-service');
app.use('/api/files', fileRoutes);
app.use('/internal', internalRoutes); // no expuesto por el gateway
finish(app);

const PORT = process.env.PORT || 4004;
waitForDb()
  .then(() => {
    app.listen(PORT, () => console.log(`[repository-service] escuchando en :${PORT} (datos en ${FILES_DIR})`));
    startOrphanCleanup();
  })
  .catch((e) => { console.error(e.message); process.exit(1); });
