import express, { type Request, type Response, type NextFunction } from 'express';
import cookieParser from 'cookie-parser';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { config, configErrors } from './config.js';
import { pool } from './db.js';
import { dbStatus, initDatabase, explainDbError } from './setup.js';
import { loadUser } from './auth.js';
import { authRouter } from './routes/auth.js';
import { projectsRouter } from './routes/projects.js';
import { accountRouter } from './routes/account.js';
import { adminRouter, categoriesRouter } from './routes/admin.js';
import { collegesRouter, adminInstitutionsRouter, institutionRouter } from './routes/institutions.js';
import { adsRouter, adminAdsRouter } from './routes/ads.js';
import { connectionsRouter } from './routes/connections.js';
import { messagesRouter, liveRouter, oversightRouter } from './routes/messages.js';
import { sarvaRouter } from './routes/sarva.js';
import { pushRouter } from './routes/push.js';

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

/** Everything currently stopping the site from working, in plain language. */
const currentProblems = () => [...configErrors, ...(dbStatus.problem ? [dbStatus.problem] : [])];

// Hostinger's edge answers /api/* itself on its hostingersite.com domains, so the
// frontend calls /px-api/* instead. Map it onto the /api routes below.
app.use((req, _res, next) => {
  if (req.url === '/px-api' || req.url.startsWith('/px-api/') || req.url.startsWith('/px-api?')) {
    req.url = '/api' + req.url.slice('/px-api'.length);
  }
  next();
});

app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());
app.use('/api', loadUser);

// ---- API ---------------------------------------------------------------------

app.get('/api/health', async (_req, res) => {
  let database = 'connected';
  try {
    await pool.query('SELECT 1');
  } catch (err) {
    database = 'unreachable';
    dbStatus.problem = explainDbError(err);
  }
  const problems = currentProblems();
  res.status(problems.length ? 503 : 200).json({
    status: problems.length ? 'needs attention' : 'online',
    database,
    tablesReady: dbStatus.ready,
    adminReady: dbStatus.adminReady,
    problems,
    timestamp: new Date().toISOString(),
  });
});

// Until the environment and database are ready, API calls explain why they can't work
// (the sign-in form shows this message) instead of failing with a generic error.
app.use('/api', (_req, res, next) => {
  if (configErrors.length || !dbStatus.ready) {
    const problems = currentProblems();
    return res.status(503).json({
      error: `The site is not fully set up yet: ${problems.join(' ') || 'the database is still starting, please retry in a moment.'}`,
    });
  }
  next();
});

app.use('/api/auth', authRouter);
app.use('/api/projects', projectsRouter);
app.use('/api/categories', categoriesRouter);
app.use('/api/colleges', collegesRouter);
app.use('/api/ads', adsRouter);
app.use('/api/connections', connectionsRouter);
app.use('/api/messages', messagesRouter);
app.use('/api/live', liveRouter);
app.use('/api/oversight/chats', oversightRouter);
app.use('/api/sarva', sarvaRouter);
app.use('/api/push', pushRouter);
app.use('/api/admin/ads', adminAdsRouter);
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
        // Pages, the notification worker and the manifest must always be the latest version
        if (/\.html$|[\\/](sw\.js|manifest\.json)$/.test(file)) res.setHeader('Cache-Control', 'no-cache');
      },
    }),
  );
  // Client-side routes (/explore, /project/:id, …) all load index.html
  app.get('*', (_req, res) => res.sendFile(path.join(distDir, 'index.html')));
} else {
  app.get('*', (_req, res) =>
    res
      .status(503)
      .type('text/plain')
      .send('ProjectX: the website build (dist/) is missing. Run "npm run build" during deployment.'),
  );
}

// ---- Errors -------------------------------------------------------------------------

// eslint-disable-next-line @typescript-eslint/no-unused-vars
app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
  if (err?.type === 'entity.too.large') return res.status(413).json({ error: 'Request is too large.' });
  if (err?.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'That record already exists.' });
  if (['ECONNREFUSED', 'ETIMEDOUT', 'ENOTFOUND', 'PROTOCOL_CONNECTION_LOST', 'ER_ACCESS_DENIED_ERROR'].includes(err?.code)) {
    console.error('Database error:', err.code);
    return res.status(503).json({ error: `Database unavailable. ${explainDbError(err)}` });
  }
  console.error(err);
  res.status(500).json({ error: 'Something went wrong on our side. Please try again.' });
});

const server = app.listen(config.port, () => {
  console.log(`ProjectX server (Node ${process.version}) listening on port ${config.port}${distDir ? ' (serving frontend)' : ' (no dist/ build found)'}`);
  for (const problem of configErrors) console.error(`CONFIG PROBLEM: ${problem}`);
  initDatabase();
});

server.on('error', (err: any) => {
  console.error(`Could not start on port ${config.port}: ${err?.code || err}`);
  process.exit(1);
});

// Log instead of crashing: a crash shows visitors a bare 503 from the host
process.on('unhandledRejection', (reason) => console.error('Unhandled rejection:', reason));
process.on('uncaughtException', (err) => console.error('Uncaught exception:', err));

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
