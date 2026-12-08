// npm run dev — local PGlite database + the app server, with a dev super admin.
// Data is kept in .pglite-dev/ (git-ignored); delete that folder to start fresh.
import { randomBytes } from 'node:crypto';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { startPglite } from './pglite.js';
import { startServer } from './index.js';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
// DEV_ADMIN_EMAIL / DEV_ADMIN_PASSWORD (e.g. from a git-ignored .env.local) override the generated dev admin.
const ADMIN_EMAIL = process.env.DEV_ADMIN_EMAIL || 'admin@example.test';
const fixedPassword = Boolean(process.env.DEV_ADMIN_PASSWORD);
const adminPassword = process.env.DEV_ADMIN_PASSWORD || randomBytes(12).toString('base64url');

const db = await startPglite({ dataDir: join(ROOT, '.pglite-dev'), port: Number(process.env.DEV_DB_PORT) || 54329 });
const app = await startServer({
  ...process.env,
  DATABASE_URL: db.url,
  PG_POOL_MAX: '1',
  PORT: process.env.PORT || '8080',
  NODE_ENV: 'development',
  SUPER_ADMIN_EMAIL: ADMIN_EMAIL,
  SUPER_ADMIN_PASSWORD: adminPassword,
});

console.log(`\nOpen http://localhost:${app.port}/  (admin: http://localhost:${app.port}/admin)`);
if (app.createdAdmin) {
  console.log(fixedPassword
    ? `Dev super admin: ${ADMIN_EMAIL}  (password from DEV_ADMIN_PASSWORD)`
    : `Dev super admin: ${ADMIN_EMAIL}  password: ${adminPassword}  (shown once)`);
} else {
  console.log(`Dev super admin ${ADMIN_EMAIL} already exists; its password was shown on the first run. Delete .pglite-dev/ to reset.`);
}

const shutdown = async () => {
  await app.stop().catch(() => {});
  await db.stop().catch(() => {});
  process.exit(0);
};
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
