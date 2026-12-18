import * as service from '../services/absensi.service.js';
import * as repo from '../repositories/absensi.repository.js';
import * as records from '../services/records.service.js';
import { sendSuccess, sendFailure } from '../utils/response.js';
export async function health(req,res){try{await repo.health();return sendSuccess(res,{message:'Layanan tersedia.',data:{status:'ok',database:'ready',engine:'MySQL'}});}catch{return sendFailure(res,{status:503,message:'Database tidak tersedia.',data:{status:'unavailable',database:'unavailable'},meta:{code:'DATABASE_UNAVAILABLE'}});}}
export async function setupStatus(req,res){return sendSuccess(res,{message:'Status penyiapan akun dimuat.',data:await service.setupStatus()});}
export async function setup(req,res){return sendSuccess(res,{status:201,message:'Admin pertama berhasil dibuat.',data:await service.setup(req.body??{})});}
export async function login(req,res){return sendSuccess(res,{message:'Login berhasil.',data:await service.login(req.body??{})});}
export async function me(req,res){const {jti,...user}=req.auth;return sendSuccess(res,{message:'Identitas akun dimuat.',data:{user}});}
export async function logout(req,res){await service.logout(req.auth.jti);return sendSuccess(res,{message:'Sesi berhasil diakhiri.',data:{loggedOut:true}});}
export async function metadata(req,res){return sendSuccess(res,{message:'Data akademik berhasil dimuat.',data:await service.metadata(req.auth)});}
export async function dashboard(req,res){return sendSuccess(res,{message:'Ringkasan dashboard berhasil dimuat.',data:await repo.dashboardSummary(req.auth.role==='Guru'?req.auth.teacherId:'')});}
export async function activity(req,res){const result=await service.activity(req.query,req.auth);return sendSuccess(res,{message:'Aktivitas dashboard dimuat.',data:result.data,meta:result.meta});}
export async function years(req,res){const result=await service.masterList('years',req.query,req.auth);return sendSuccess(res,{message:'Tahun ajaran berhasil dimuat.',data:result.data,meta:result.meta});}
export async function createYear(req,res){return sendSuccess(res,{status:201,message:'Tahun ajaran dan semester Ganjil/Genap berhasil dibuat.',data:await service.createYear(req.body??{},req.auth)});}
export async function periods(req,res){const result=await service.masterList('periods',req.query,req.auth);return sendSuccess(res,{message:'Periode akademik berhasil dimuat.',data:result.data,meta:result.meta});}
export async function activePeriod(req,res){return sendSuccess(res,{message:'Periode aktif berhasil dimuat.',data:await repo.activePeriodDetails()});}
export async function activatePeriod(req,res){return sendSuccess(res,{message:'Periode aktif berhasil diubah.',data:await service.activatePeriod(req.params.periodId,req.auth)});}
export async function students(req,res){const result=await service.studentList(req.query,req.auth);return sendSuccess(res,{message:'Data siswa berhasil dimuat.',data:result.data,meta:result.meta});}
export async function student(req,res){return sendSuccess(res,{message:'Data siswa dimuat.',data:await service.getMaster('students',req.params.id,req.auth)});}
export async function createStudent(req,res){return sendSuccess(res,{status:201,message:'Siswa berhasil ditambahkan.',data:await service.addStudent(req.body??{},req.auth)});}
export async function teachers(req,res){const result=await service.masterList('teachers',req.query,req.auth);return sendSuccess(res,{message:'Data guru berhasil dimuat.',data:result.data,meta:result.meta});}
export async function teacher(req,res){return sendSuccess(res,{message:'Data guru dimuat.',data:await service.getMaster('teachers',req.params.id,req.auth)});}
export async function createTeacher(req,res){return sendSuccess(res,{status:201,message:'Guru berhasil ditambahkan.',data:await service.addTeacher(req.body??{},req.auth)});}
export async function groups(req,res){const result=await service.masterList('groups',req.query,req.auth);return sendSuccess(res,{message:'Data kelompok berhasil dimuat.',data:result.data,meta:result.meta});}
export async function group(req,res){return sendSuccess(res,{message:'Data kelompok dimuat.',data:await service.getMaster('groups',req.params.id,req.auth)});}
export async function createGroup(req,res){return sendSuccess(res,{status:201,message:'Kelompok berhasil ditambahkan.',data:await service.addGroup(req.body??{},req.auth)});}
export async function users(req,res){const result=await service.listUsers(req.query);return sendSuccess(res,{message:'Daftar akun berhasil dimuat.',data:result.data,meta:result.meta});}
export async function user(req,res){const row=await repo.findUser(req.params.userId);if(!row)throw Object.assign(new Error('Akun tidak ditemukan.'),{status:404,code:'USER_NOT_FOUND'});return sendSuccess(res,{message:'Detail akun dimuat.',data:row});}
export async function createUser(req,res){return sendSuccess(res,{status:201,message:'Akun berhasil dibuat.',data:await service.addUser(req.body??{},req.auth)});}
export async function patchUser(req,res){return sendSuccess(res,{message:'Akun berhasil diperbarui.',data:await service.editUser(req.params.userId,req.body??{},req.auth)});}
export async function dailyRoster(req,res){return sendSuccess(res,{message:'Roster absensi harian berhasil dimuat.',data:await service.attendanceList(req.query,req.auth)});}
export async function attendance(req,res){const result=await records.attendanceList(req.query,req.auth);return sendSuccess(res,{message:'Catatan absensi berhasil dimuat.',data:result.data,meta:result.meta});}
export async function attendanceDetail(req,res){return sendSuccess(res,{message:'Detail absensi dimuat.',data:await records.attendanceDetail(req.params.attendanceId,req.auth)});}
export async function attendanceHistory(req,res){const result=await records.studentHistory(req.params.studentId,req.query,req.auth);return sendSuccess(res,{message:'Histori absensi siswa dimuat.',data:result.records,meta:{...result.meta,student:result.student}});}
export async function attendanceRecap(req,res){const result=await records.recap(req.query,req.auth);const {meta,...data}=result;return sendSuccess(res,{message:'Rekap absensi berhasil dihitung.',data,meta});}
export async function attendanceReport(req,res){return sendSuccess(res,{message:'Laporan absensi berhasil disusun.',data:await records.attendanceReport(req.query,req.auth)});}
export async function studentReport(req,res){return sendSuccess(res,{message:'Laporan siswa berhasil disusun.',data:await records.studentReport(req.params.studentId,req.query,req.auth)});}
export async function deleteAttendance(req,res){return sendSuccess(res,{message:'Catatan absensi dihapus.',data:await records.removeAttendance(req.params.attendanceId,req.auth)});}
export async function patchMaster(req,res){return sendSuccess(res,{message:'Data berhasil diperbarui.',data:await service.editMaster(req.params.kind,req.params.id,req.body??{},req.auth)});}
export async function deactivateMaster(req,res){return sendSuccess(res,{message:'Data berhasil dinonaktifkan.',data:await service.editMaster(req.params.kind,req.params.id,{recordStatus:'Nonaktif'},req.auth)});}
export async function deactivateUser(req,res){return sendSuccess(res,{message:'Akun berhasil dinonaktifkan.',data:await service.editUser(req.params.userId,{recordStatus:'Nonaktif'},req.auth)});}
export async function saveAttendance(req,res){return sendSuccess(res,{message:'Absensi berhasil disimpan.',data:await service.saveAttendance(req.body??{},req.auth)});}
export async function narratives(req,res){const result=await records.narrativeList(req.query,req.auth);return sendSuccess(res,{message:'Narasi berhasil dimuat.',data:result.data,meta:result.meta});}
export async function narrativeDetail(req,res){return sendSuccess(res,{message:'Detail narasi dimuat.',data:await records.narrativeDetail(req.params.narrativeId,req.auth)});}
export async function patchNarrative(req,res){return sendSuccess(res,{message:'Narasi diperbarui.',data:await records.editNarrative(req.params.narrativeId,req.body??{},req.auth)});}
export async function deleteNarrative(req,res){return sendSuccess(res,{message:'Narasi dihapus.',data:await records.removeNarrative(req.params.narrativeId,req.auth)});}
export async function createNarrative(req,res){return sendSuccess(res,{status:201,message:'Narasi berhasil ditambahkan.',data:{narrativeId:await service.addNarrative(req.body??{},req.auth)}});}
