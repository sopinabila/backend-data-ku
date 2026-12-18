import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const backendDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
function integer(name, fallback, min, max) {
  const value = Number(process.env[name] ?? fallback);
  if (!Number.isInteger(value) || value < min || value > max) throw new Error(`Konfigurasi ${name} tidak valid.`);
  return value;
}
export const env = Object.freeze({
  nodeEnv: process.env.NODE_ENV?.trim() || 'development',
  host: process.env.HOST?.trim() || '127.0.0.1',
  port: integer('PORT', 3000, 1, 65535),
  database: Object.freeze({
    host: process.env.DB_HOST?.trim() || '127.0.0.1', port: integer('DB_PORT', 3306, 1, 65535),
    name: process.env.DB_NAME?.trim() || 'absensi_siswa', user: process.env.DB_USER?.trim() || 'root',
    password: process.env.DB_PASSWORD || '', connectionLimit: integer('DB_CONNECTION_LIMIT', 10, 1, 100),
  }),
  authTokenSecret: process.env.AUTH_TOKEN_SECRET || '', webDistPath: path.resolve(backendDir, 'web/dist'),
});
