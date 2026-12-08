// Entry point: reads the environment, migrates the database, bootstraps the super admin and serves.
import { createServer } from 'node:http';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createPool, migrate } from './db.js';
import { createApp } from './app.js';
import { loadContentFile } from './content.js';
import { hashPassword } from './security.js';
import { startLinkWorker } from './cs/outbox.js';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const PUBLIC_DIR = join(ROOT, 'public');

// Creates the super admin from SUPER_ADMIN_EMAIL + SUPER_ADMIN_PASSWORD when no user has that email.
// Returns true when it created the account. Never logs the password.
export async function bootstrapSuperAdmin(pool, email, password) {
  if (!email || !password) return false;
  const mail = email.trim().toLowerCase();
  if (password.length < 10) {
    console.warn('SUPER_ADMIN_PASSWORD is shorter than 10 characters; super admin not created.');
    return false;
  }
  const hash = await hashPassword(password);
  const { rows } = await pool.query(
    `INSERT INTO users (name, email, password_hash, role, status, approved_at)
     VALUES ('Super admin', $1, $2, 'admin', 'approved', now()) ON CONFLICT (email) DO NOTHING RETURNING id`, [mail, hash]);
  if (rows.length) {
    await pool.query(`INSERT INTO audit (actor_id, action, target_user_id, detail) VALUES (NULL, 'bootstrap_admin', $1, '{"via":"env"}')`, [rows[0].id]);
    console.log(`Created super admin ${mail}.`);
    return true;
  }
  return false;
}

export async function startServer(env = process.env) {
  if (!env.DATABASE_URL) throw new Error('DATABASE_URL is not set.');
  const production = env.NODE_ENV === 'production';
  const content = loadContentFile(join(PUBLIC_DIR, 'content.json'));
  const pool = createPool(env.DATABASE_URL, { max: Number(env.PG_POOL_MAX) || 10 });
  await migrate(pool);
  const createdAdmin = await bootstrapSuperAdmin(pool, env.SUPER_ADMIN_EMAIL, env.SUPER_ADMIN_PASSWORD);
  const handler = createApp({
    pool, content, publicDir: PUBLIC_DIR, publicUrl: env.PUBLIC_URL || null, production,
    superAdminEmail: env.SUPER_ADMIN_EMAIL || null, env,
  });
  const server = createServer(handler);
  server.requestTimeout = 60000;
  server.headersTimeout = 20000;
  const port = Number(env.PORT) || 8080;
  await new Promise((ok) => server.listen(port, ok));
  console.log(`Listening on port ${port} (${content.list.length} tests in ${content.modules.length} modules).`);

  // Delivers cs_outbox rows to chat every 2 s and pulls chat's change feed every 5 minutes.
  const stopWorker = startLinkWorker(pool, env, { content });

  const stop = async () => {
    await stopWorker();
    await new Promise((ok) => server.close(ok));
    await pool.end();
  };
  return { server, pool, port, stop, createdAdmin };
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  startServer().then(({ stop }) => {
    let stopping = false;
    for (const sig of ['SIGTERM', 'SIGINT']) {
      process.on(sig, () => {
        if (stopping) return;
        stopping = true;
        stop().then(() => process.exit(0), () => process.exit(1));
        setTimeout(() => process.exit(0), 10000).unref();
      });
    }
  }).catch((err) => {
    console.error(`Startup failed: ${err.message}`);
    process.exit(1);
  });
}
