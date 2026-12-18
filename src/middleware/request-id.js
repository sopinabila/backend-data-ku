import { randomUUID } from 'node:crypto';

export function requestId(req, res, next) {
  const id = randomUUID();
  res.setHeader('X-Request-Id', id);
  req.requestId = id;
  next();
}
