import fs from 'fs';
import { createApp, finish, requireEnv } from '../../shared/app.js';
import { waitForDb } from '../../shared/db.js';
import companyRoutes from './routes/company.routes.js';
import areaRoutes from './routes/area.routes.js';
import positionRoutes from './routes/position.routes.js';
import { COMPANY_DIR } from './helpers/company.helper.js';

requireEnv('POSTGRES_DB', 'POSTGRES_USER', 'POSTGRES_PASSWORD', 'JWT_SECRET');

fs.mkdirSync(COMPANY_DIR, { recursive: true });

const app = createApp('org-service');
app.use('/api/company', companyRoutes);
app.use('/api/areas', areaRoutes);
app.use('/api/positions', positionRoutes);
finish(app);

const PORT = process.env.PORT || 4006;
waitForDb()
  .then(() => app.listen(PORT, () => console.log(`[org-service] escuchando en :${PORT}`)))
  .catch((e) => { console.error(e.message); process.exit(1); });
