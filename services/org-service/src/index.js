import fs from 'fs';
import path from 'path';
import { createApp, finish, requireEnv } from '../../shared/app.js';
import { waitForDb } from '../../shared/db.js';
import company from './company.js';
import areas from './areas.js';
import positions from './positions.js';

requireEnv('POSTGRES_DB', 'POSTGRES_USER', 'POSTGRES_PASSWORD', 'JWT_SECRET');

const DATA_DIR = process.env.DATA_DIR || '/data';
fs.mkdirSync(path.join(DATA_DIR, 'company'), { recursive: true });

const app = createApp('org-service');
app.use('/api/company', company);
app.use('/api/areas', areas);
app.use('/api/positions', positions);
finish(app);

const PORT = process.env.PORT || 4006;
waitForDb()
  .then(() => app.listen(PORT, () => console.log(`[org-service] escuchando en :${PORT}`)))
  .catch((e) => { console.error(e.message); process.exit(1); });
