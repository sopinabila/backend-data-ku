import { sendFailure } from '../utils/response.js';

export function notFound(req, res) {
  return sendFailure(res, {
    status: 404,
    message: 'Rute tidak ditemukan.',
    meta: { code: 'ROUTE_NOT_FOUND' },
  });
}

export function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);
  if (error?.code === 'ER_DUP_ENTRY') {
    return sendFailure(res, { status: 409, message: 'Data dengan identitas yang sama sudah tersedia.', meta: { code: 'RESOURCE_CONFLICT' } });
  }
  if (error?.code === 'ER_NO_REFERENCED_ROW_2' || error?.code === 'ER_ROW_IS_REFERENCED_2') {
    return sendFailure(res, { status: 409, message: 'Perubahan bertentangan dengan data yang masih terhubung.', meta: { code: 'RELATION_CONFLICT' } });
  }
  const isInputError = Number.isInteger(error?.status) && error.status >= 400 && error.status < 500;
  const status = isInputError ? error.status : 500;
  const code = isInputError ? (error.code || 'INVALID_REQUEST') : 'INTERNAL_ERROR';
  const message = isInputError ? error.message : 'Terjadi kesalahan internal.';
  if (!isInputError) console.error(`[${req.requestId ?? 'no-request-id'}] Permintaan gagal.`);
  return sendFailure(res, { status, message, meta: { code } });
}
