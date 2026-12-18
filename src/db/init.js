import { pool } from '../config/database.js';

// The MySQL schema and synthetic seed are maintained in ../database/demoData.sql.
// This command only checks readiness; it never replays seed data into an existing DB.
export async function initializeDatabase() {
  await pool.query('SELECT 1');
  await pool.query(`CREATE TABLE IF NOT EXISTS audit_events (
    audit_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    actor_user_id BIGINT UNSIGNED NULL,
    action_name ENUM('CREATE','UPDATE','DELETE') NOT NULL,
    entity_type VARCHAR(32) NOT NULL,
    entity_id VARCHAR(80) NOT NULL,
    occurred_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_audit_occurred(occurred_at),
    INDEX idx_audit_entity(entity_type,entity_id),
    CONSTRAINT fk_audit_actor FOREIGN KEY (actor_user_id) REFERENCES users(user_id) ON UPDATE CASCADE ON DELETE SET NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci`);
  await pool.query('DELETE FROM audit_events WHERE occurred_at < UTC_TIMESTAMP() - INTERVAL 365 DAY');
  await pool.query('DELETE FROM auth_sessions WHERE expires_at < UTC_TIMESTAMP() - INTERVAL 90 DAY OR revoked_at < UTC_TIMESTAMP() - INTERVAL 90 DAY');
  const [tables] = await pool.query("SELECT COUNT(*) AS n FROM information_schema.tables WHERE table_schema=DATABASE() AND table_name IN ('students','teachers','class_groups','academic_years','academic_periods','attendance_records','narratives','users','auth_sessions')");
  if (Number(tables[0].n) !== 9) throw new Error('Skema absensi_siswa belum lengkap. Import database/demoData.sql terlebih dahulu.');
  return true;
}
