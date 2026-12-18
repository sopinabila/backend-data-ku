import mysql from 'mysql2/promise';
import { env } from './env.js';
export const pool = mysql.createPool({
  host: env.database.host, port: env.database.port, database: env.database.name,
  user: env.database.user, password: env.database.password,
  waitForConnections: true, connectionLimit: env.database.connectionLimit, queueLimit: 0,
  charset: 'utf8mb4', timezone: 'Z', decimalNumbers: true,
});
export async function closeDatabase() { await pool.end(); }
