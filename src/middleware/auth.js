import { decodeToken } from '../services/absensi.service.js';
import { sendFailure } from '../utils/response.js';
export async function authenticate(req,res,next){const match=/^Bearer ([A-Za-z0-9._~-]+)$/.exec(req.get('authorization')||'');const identity=match?await decodeToken(match[1]):null;if(!identity)return sendFailure(res,{status:401,message:'Sesi tidak valid atau sudah berakhir.',meta:{code:'UNAUTHENTICATED'}});req.auth=identity;return next();}
export function requireRole(...roles){return (req,res,next)=>roles.includes(req.auth?.role)?next():sendFailure(res,{status:403,message:'Akun tidak memiliki izin untuk tindakan ini.',meta:{code:'FORBIDDEN'}});}
