import fs from 'node:fs';
import express from 'express';
import { env } from './config/env.js';
import { requestId } from './middleware/request-id.js';
import { errorHandler, notFound } from './middleware/error-handler.js';
import { apiRouter } from './routes/api.routes.js';

export const app = express();
app.disable('x-powered-by');
app.use(requestId);
app.use(express.json({ limit: '32kb' }));
app.use('/api/v1', apiRouter);

if (env.nodeEnv === 'production' && fs.existsSync(env.webDistPath)) {
  app.use(express.static(env.webDistPath));
  app.use((req, res, next) => {
    const indexPath = `${env.webDistPath}/index.html`;
    if (req.method === 'GET' && !req.path.startsWith('/api/') && fs.existsSync(indexPath)) return res.sendFile(indexPath);
    return next();
  });
}

app.use(notFound);
app.use(errorHandler);
