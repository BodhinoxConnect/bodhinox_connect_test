// Local development and tests only: an in-process Postgres (PGlite) behind a Postgres socket,
// so the server talks to it through the normal `pg` driver. Needs the dev dependencies.
import { PGlite } from '@electric-sql/pglite';
import { PGLiteSocketServer } from '@electric-sql/pglite-socket';

// dataDir: a folder to keep data between runs, or undefined for memory only.
export async function startPglite({ dataDir, port = 0, host = '127.0.0.1' } = {}) {
  const db = await PGlite.create(dataDir ? { dataDir } : {});
  const server = new PGLiteSocketServer({ db, port, host });
  await server.start();
  const conn = server.getServerConn(); // "host:port"
  const actualPort = Number(conn.split(':').pop());
  return {
    // PGlite is a single session: use a pool of one connection (PG_POOL_MAX=1).
    url: `postgres://postgres:postgres@${host}:${actualPort}/postgres`,
    port: actualPort,
    async stop() {
      await server.stop();
      await db.close();
    },
  };
}
