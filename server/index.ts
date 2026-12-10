import express, { type Request, type Response, type NextFunction } from 'express';
import cookieParser from 'cookie-parser';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { config } from './config.js';
import { pool } from './db.js';
import { loadUser } from './auth.js';
import { authRouter } from './routes/auth.js';
import { projectsRouter } from './routes/projects.js';
import { accountRouter } from './routes/account.js';
import { adminRouter, categoriesRouter } from './routes/admin.js';
import { collegesRouter, adminInstitutionsRouter, institutionRouter } from './routes/institutions.js';

const app = express();

// Hostinger (and most hosts) put a proxy in front of Node; trust it for req.ip / HTTPS
app.set('trust proxy', 1);
app.disable('x-powered-by');

// Basic hardening headers (no extra dependency needed)
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  if (config.isProduction) res.setHeader('Strict-Transport-Security', 'max-age=15552000; includeSubDomains');
  next();
});

app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());
app.use('/api', loadUser);

// ---- API ---------------------------------------------------------------------

app.get('/api/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'online', database: 'connected', timestamp: new Date().toISOString() });
  } catch {
    res.status(503).json({ status: 'degraded', database: 'unreachable', timestamp: new Date().toISOString() });
  }
});

app.use('/api/auth', authRouter);
app.use('/api/projects', projectsRouter);
app.use('/api/categories', categoriesRouter);
app.use('/api/colleges', collegesRouter);
app.use('/api/admin', adminInstitutionsRouter);
app.use('/api/admin', adminRouter);
app.use('/api/institution', institutionRouter);
app.use('/api', accountRouter);

app.use('/api', (_req, res) => res.status(404).json({ error: 'Not found' }));

// ---- Frontend (production build) ------------------------------------------------
// In production one Node app serves both the API and the built React site.

const here = path.dirname(fileURLToPath(import.meta.url));
const distDir = [path.resolve(here, '../dist'), path.resolve(here, '../../dist')].find((d) =>
  fs.existsSync(path.join(d, 'index.html')),
);

if (distDir) {
  app.use(
    express.static(distDir, {
      index: false,
      maxAge: '1y', // hashed asset filenames
      setHeaders: (res, file) => {
        if (file.endsWith('.html')) res.setHeader('Cache-Control', 'no-cache');
      },
    }),
  );
  // Client-side routes (/explore, /project/:id, …) all load index.html
  app.get('*', (_req, res) => res.sendFile(path.join(distDir, 'index.html')));
}

// ---- Errors -------------------------------------------------------------------------

// eslint-disable-next-line @typescript-eslint/no-unused-vars
app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
  if (err?.type === 'entity.too.large') return res.status(413).json({ error: 'Request is too large.' });
  if (err?.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'That record already exists.' });
  console.error(err);
  res.status(500).json({ error: 'Something went wrong on our side. Please try again.' });
});

const server = app.listen(config.port, () => {
  console.log(`ProjectX server listening on port ${config.port}${distDir ? ' (serving frontend)' : ' (API only)'}`);
});

// Let in-flight requests finish when the host restarts the app
const shutdown = (signal: string) => {
  console.log(`${signal} received, shutting down...`);
  server.close(() => {
    pool.end().finally(() => process.exit(0));
  });
  setTimeout(() => process.exit(1), 10_000).unref();
};
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
