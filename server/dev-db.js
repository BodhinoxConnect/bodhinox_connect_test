// npm run dev:db — runs a local PGlite Postgres on a socket until stopped (Ctrl+C).
// Data is kept in .pglite-dev/ (git-ignored). Port: DEV_DB_PORT or 54329.
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { startPglite } from './pglite.js';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const db = await startPglite({ dataDir: join(ROOT, '.pglite-dev'), port: Number(process.env.DEV_DB_PORT) || 54329 });
console.log(`PGlite is running. Use:\n  DATABASE_URL=${db.url}\n  PG_POOL_MAX=1`);
process.on('SIGINT', () => db.stop().then(() => process.exit(0)));
process.on('SIGTERM', () => db.stop().then(() => process.exit(0)));
