export function sendSuccess(res, { message, data, meta = null, status = 200 }) {
  return res.status(status).json({ success: true, message, data, meta });
}

export function sendFailure(res, { message, status, data = null, meta = null }) {
  return res.status(status).json({ success: false, message, data, meta });
}
