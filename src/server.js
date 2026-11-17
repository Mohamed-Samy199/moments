import app from './app.bootstrap.js';
import { env } from './config/env.config.js';
import { connectDatabase, disconnectDatabase } from './db/connection.db.js';

let server;
let shuttingDown = false;

async function startServer() {
  await connectDatabase();
  server = app.listen(env.PORT, () => {
    console.info(`[server] Moments backend listening on port ${env.PORT} (${env.NODE_ENV})`);
  });
}

async function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.info(`[server] ${signal} received; shutting down`);

  const forceExit = setTimeout(() => process.exit(1), 10000);
  forceExit.unref();

  try {
    if (server) {
      await new Promise((resolve, reject) => {
        server.close((error) => error ? reject(error) : resolve());
      });
    }
    await disconnectDatabase();
    clearTimeout(forceExit);
    process.exit(0);
  } catch (error) {
    console.error('[server] graceful shutdown failed:', error);
    process.exit(1);
  }
}

process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));

startServer().catch(async (error) => {
  console.error('[server] failed to start:', error);
  await disconnectDatabase().catch(() => {});
  process.exitCode = 1;
});
