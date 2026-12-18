import { randomUUID } from 'node:crypto';
import { env } from '../src/config/env.js';
import { pool, closeDatabase } from '../src/config/database.js';

const base = process.env.API_BASE_URL || `http://${env.host}:${env.port}/api/v1`;
const fixture = `phase6-${randomUUID()}`;
const password = `Fixture-${randomUUID()}-Aa9!`;
const state = { teachers: [], groups: [], students: [], emails: [], entityIds: [], attendanceIds: [], narrativeIds: [] };
let token = '';

function assert(condition, message) { if (!condition) throw new Error(message); }
async function call(path, { method = 'GET', body, bearer = token, expected = 200 } = {}) {
  const response = await fetch(`${base}${path}`, {
    method,
    headers: { ...(body === undefined ? {} : { 'Content-Type': 'application/json' }), ...(bearer ? { Authorization: `Bearer ${bearer}` } : {}) },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  let result;
  try { result = await response.json(); } catch { throw new Error(`${method} ${path}: respons bukan JSON (${response.status}).`); }
  assert(response.status === expected, `${method} ${path}: mengharapkan HTTP ${expected}, mendapat ${response.status} (${result.message || 'tanpa pesan'}).`);
  if (expected < 400) assert(result.success, `${method} ${path}: ${result.message || 'success=false'}`);
  return result;
}
async function list(path) { const result = await call(path); assert(Array.isArray(result.data), `${path}: data harus berupa daftar.`);assert(result.meta?.page >= 1 && result.meta?.pageSize >= 1 && Number.isFinite(result.meta?.total), `${path}: metadata pagination tidak lengkap.`);return result.data; }
async function cleanup() {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    if (state.students.length) {
      await conn.execute(`DELETE FROM attendance_records WHERE student_id IN (${state.students.map(() => '?').join(',')})`, state.students);
      await conn.execute(`DELETE FROM narratives WHERE student_id IN (${state.students.map(() => '?').join(',')})`, state.students);
      await conn.execute(`DELETE FROM students WHERE student_id IN (${state.students.map(() => '?').join(',')})`, state.students);
    }
    if (state.emails.length) await conn.execute(`DELETE FROM users WHERE email IN (${state.emails.map(() => '?').join(',')})`, state.emails);
    if (state.groups.length) await conn.execute(`DELETE FROM class_groups WHERE group_id IN (${state.groups.map(() => '?').join(',')})`, state.groups);
    if (state.teachers.length) await conn.execute(`DELETE FROM teachers WHERE teacher_id IN (${state.teachers.map(() => '?').join(',')})`, state.teachers);
    const ids = [...new Set([...state.entityIds, ...state.attendanceIds, ...state.narrativeIds])];
    if (ids.length) await conn.execute(`DELETE FROM audit_events WHERE entity_id IN (${ids.map(() => '?').join(',')})`, ids);
    await conn.commit();
    const checks = [
      ["SELECT COUNT(*) AS n FROM students WHERE full_name LIKE ?", [`${fixture}%`]],
      ["SELECT COUNT(*) AS n FROM class_groups WHERE group_name LIKE ?", [`${fixture}%`]],
      ["SELECT COUNT(*) AS n FROM teachers WHERE full_name LIKE ?", [`${fixture}%`]],
      ["SELECT COUNT(*) AS n FROM users WHERE email LIKE ?", [`${fixture}%`]],
      ...(state.students.length ? [
        [`SELECT COUNT(*) AS n FROM attendance_records WHERE student_id IN (${state.students.map(() => '?').join(',')})`, state.students],
        [`SELECT COUNT(*) AS n FROM narratives WHERE student_id IN (${state.students.map(() => '?').join(',')})`, state.students],
      ] : []),
      ...(ids.length ? [[`SELECT COUNT(*) AS n FROM audit_events WHERE entity_id IN (${ids.map(() => '?').join(',')})`, ids]] : []),
    ];
    for (const [sql, values] of checks) { const [[{ n }]] = await conn.execute(sql, values);assert(Number(n) === 0, `Cleanup menyisakan ${n} baris fixture.`); }
  } catch (error) { await conn.rollback(); throw error; }
  finally { conn.release(); }
}

try {
  const status = (await call('/auth/setup-status', { bearer: '', expected: 200 })).data;
  let credentials;
  if (status.setupRequired) {
    const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
    assert(ADMIN_NAME && ADMIN_EMAIL && ADMIN_PASSWORD, 'Setup Admin diperlukan. Atur ADMIN_NAME, ADMIN_EMAIL, dan ADMIN_PASSWORD (12–128 karakter) sebelum menjalankan npm run verify:api. Nilai tidak dicetak oleh skrip.');
    const setup = await call('/auth/setup', { method: 'POST', bearer: '', expected: 201, body: { fullName: ADMIN_NAME, email: ADMIN_EMAIL, password: ADMIN_PASSWORD } });
    token = setup.data.accessToken;
    credentials = { email: ADMIN_EMAIL, password: ADMIN_PASSWORD };
    console.log('Akun Admin awal berhasil disiapkan dan akan dipertahankan.');
  } else {
    const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
    assert(ADMIN_EMAIL && ADMIN_PASSWORD, 'Akun Admin sudah ada. Atur ADMIN_EMAIL dan ADMIN_PASSWORD untuk login; nilai tidak dicetak oleh skrip.');
    credentials = { email: ADMIN_EMAIL, password: ADMIN_PASSWORD };
  }
  const login = await call('/auth/login', { method: 'POST', bearer: '', expected: 200, body: credentials });
  token = login.data.accessToken;

  await call('/auth/me');
  await call('/dashboard/summary');
  await call('/dashboard/activity?page=1&pageSize=5');
  await list('/academic-years?page=1&pageSize=5');
  const periods = await list('/academic-periods?page=1&pageSize=5');
  const period = periods[0];
  assert(period?.periodId, 'Database harus memiliki setidaknya satu periode untuk memeriksa laporan dan rekap.');
  await call('/academic-periods/active');
  await list('/students?page=1&pageSize=1');
  await list('/groups?page=1&pageSize=1');
  await list('/teachers?page=1&pageSize=1');
  await list('/users?page=1&pageSize=1');
  const existingStudents = (await call('/students?page=1&pageSize=100')).data;
  const today = new Date(Date.now() - new Date().getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
  await call(`/attendance/daily?date=${today}`);
  await call(`/attendance?date=${today}&page=1&pageSize=5`);
  await call(`/attendance/recap?periodId=${period.periodId}&view=student&page=1&pageSize=5`);
  await call(`/attendance/recap?periodId=${period.periodId}&view=group&page=1&pageSize=5`);
  await call(`/reports/attendance?periodId=${period.periodId}`);
  await call(`/narratives?page=1&pageSize=5`);

  const teacherA = await call('/teachers', { method: 'POST', expected: 201, body: { fullName: `${fixture} guru A` } });
  const teacherB = await call('/teachers', { method: 'POST', expected: 201, body: { fullName: `${fixture} guru B` } });
  state.teachers.push(teacherA.data.teacherId, teacherB.data.teacherId);state.entityIds.push(...state.teachers);
  const groupA = await call('/groups', { method: 'POST', expected: 201, body: { groupName: `${fixture} kelompok A`, teacherId: teacherA.data.teacherId, capacity: 10 } });
  const groupB = await call('/groups', { method: 'POST', expected: 201, body: { groupName: `${fixture} kelompok B`, teacherId: teacherB.data.teacherId, capacity: 10 } });
  state.groups.push(groupA.data.groupId, groupB.data.groupId);state.entityIds.push(...state.groups);
  const studentA = await call('/students', { method: 'POST', expected: 201, body: { fullName: `${fixture} siswa A`, groupId: groupA.data.groupId } });
  const studentB = await call('/students', { method: 'POST', expected: 201, body: { fullName: `${fixture} siswa B`, groupId: groupB.data.groupId } });
  state.students.push(studentA.data.studentId, studentB.data.studentId);state.entityIds.push(...state.students);
  const teacherEmail = `${fixture}@example.invalid`;state.emails.push(teacherEmail);
  const teacherAccount = await call('/users', { method: 'POST', expected: 201, body: { fullName: `${fixture} akun guru`, email: teacherEmail, password, role: 'Guru', teacherId: teacherA.data.teacherId } });
  state.entityIds.push(String(teacherAccount.data.userId));

  const teacherLogin = await call('/auth/login', { method: 'POST', bearer: '', expected: 200, body: { email: teacherEmail, password } });
  const adminToken = token;token = teacherLogin.data.accessToken;
  const scopedGroups = await list('/groups?page=1&pageSize=100');
  const scopedStudents = (await call('/students?page=1&pageSize=100')).data;
  assert(scopedGroups.length === 1 && scopedGroups[0].groupId === groupA.data.groupId, 'Cakupan Guru harus terbatas ke kelompok penugasannya.');
  assert(scopedStudents.length === 1 && scopedStudents[0].studentId === studentA.data.studentId, 'Cakupan Guru harus terbatas ke siswanya.');
  await call('/narratives', { method: 'POST', expected: 403, body: { studentId: studentB.data.studentId, noteDate: today, narrativeText: 'Narasi uji di luar cakupan guru.' } });
  token = adminToken;

  const saved = await call('/attendance/daily', { method: 'PUT', body: { date: today, periodId: period.periodId, entries: [{ studentId: studentA.data.studentId, attendanceStatus: 'Hadir' }] } });
  assert(saved.data.savedCount === 1, 'Satu catatan absensi fixture harus tersimpan.');
  const attendanceId = `${today}-${studentA.data.studentId}`;state.attendanceIds.push(attendanceId);
  const attendanceList = await call(`/attendance?date=${today}&groupId=${encodeURIComponent(groupA.data.groupId)}&page=1&pageSize=5`);
  assert(attendanceList.data.some(row => row.studentId === studentA.data.studentId), 'Filter absensi harus mengembalikan catatan fixture.');
  await call(`/attendance/${encodeURIComponent(attendanceId)}`);
  await call(`/students/${encodeURIComponent(studentA.data.studentId)}/attendance-history?page=1&pageSize=5`);
  await call(`/reports/attendance/students/${encodeURIComponent(studentA.data.studentId)}?periodId=${period.periodId}`);

  const createdNarrative = await call('/narratives', { method: 'POST', expected: 201, body: { studentId: studentA.data.studentId, noteDate: today, narrativeText: 'Narasi uji Phase 6 untuk memastikan hak akses dan audit.' } });
  const narrativeId = createdNarrative.data.narrativeId;state.narrativeIds.push(String(narrativeId));
  await call(`/narratives/${narrativeId}`);
  await call(`/narratives/${narrativeId}`, { method: 'PATCH', body: { narrativeText: 'Narasi uji Phase 6 telah diperbarui untuk verifikasi.' } });
  await call(`/narratives/${narrativeId}`, { method: 'DELETE' });
  await call(`/attendance/${encodeURIComponent(attendanceId)}`, { method: 'DELETE' });
  console.log('API terautentikasi lolos: master/pagination, dashboard, role Guru, absensi, histori, rekap, laporan, narasi CRUD, dan audit.');
} catch (error) {
  console.error(`Verifikasi gagal: ${error.message}`);
  process.exitCode = 1;
} finally {
  try { await cleanup();console.log('Fixture Phase 6 dibersihkan dari tabel aplikasi dan audit.'); }
  catch (error) { console.error(`Pembersihan fixture gagal; periksa prefix ${fixture}: ${error.message}`);process.exitCode = 1; }
  await closeDatabase();
}
