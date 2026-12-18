import { createServer } from 'node:http';
import { app } from './app.js';
import { env } from './config/env.js';
import { closeDatabase } from './config/database.js';
import { initializeDatabase } from './db/init.js';
const server = createServer(app);
let shuttingDown = false;
try {
  await initializeDatabase();
} catch (error) {
  console.error(`MySQL belum siap: ${error.message}`);
  await closeDatabase();
  process.exit(1);
}
server.listen(env.port, env.host, () => {
  console.info(`Absensi Siswa API siap di http://${env.host}:${env.port}`);
  console.info(`MySQL: ${env.database.name} @ ${env.database.host}:${env.database.port}`);
});

async function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.info(`Menerima ${signal}; menutup server.`);
  const forceExit = setTimeout(() => {
    console.error('Shutdown melewati batas waktu.');
    process.exit(1);
  }, 10_000);
  forceExit.unref();

  server.close(async (error) => {
    try {
      await closeDatabase();
      if (error) process.exitCode = 1;
      else console.info('Server dan database ditutup dengan bersih.');
    } catch {
      console.error('Database gagal ditutup dengan bersih.');
      process.exitCode = 1;
    } finally {
      clearTimeout(forceExit);
    }
  });
}

process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));
