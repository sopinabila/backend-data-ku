import { initializeDatabase } from '../src/db/init.js';
import { closeDatabase } from '../src/config/database.js';
try {
  await initializeDatabase();
  console.info('MySQL absensi_siswa siap; skema dan data yang ada tidak diubah.');
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally { await closeDatabase(); }
