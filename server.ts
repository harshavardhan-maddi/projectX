import 'dotenv/config';
import cookieParser from 'cookie-parser';
import express from 'express';
import path from 'path';
import { ensureSeeded } from './src/db/seed.ts';
import { createRateLimiter } from './src/middleware/rateLimit.ts';
import adminRoutes from './src/routes/admin.ts';
import authRoutes from './src/routes/auth.ts';
import projectRoutes from './src/routes/projects.ts';
import userRoutes from './src/routes/users.ts';

function parseCliArg(flag: string): string | undefined {
  const idx = process.argv.indexOf(flag);
  if (idx !== -1 && idx + 1 < process.argv.length) {
    return process.argv[idx + 1];
  }
  const eq = process.argv.find((a) => a.startsWith(`${flag}=`));
  return eq ? eq.slice(flag.length + 1) : undefined;
}

async function startServer() {
  const app = express();
  const PORT = parseInt(parseCliArg('--port') || process.env.PORT || '3000', 10);
  const HOST = parseCliArg('--host') || '0.0.0.0';

  app.set('trust proxy', 1);

  // Basic security headers & XSS mitigation
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.use(express.json({ limit: '4mb' }));
  app.use(cookieParser());

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // Lazily ensure categories and seed records exist on first API request (no eager startup probe)
  app.use('/api', async (_req, _res, next) => {
    await ensureSeeded();
    next();
  });

  // Rate limit auth endpoints
  app.use('/api/auth', createRateLimiter(60_000, 40), authRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api', projectRoutes);
  app.use('/api', userRoutes);

  // Return JSON 404 for unknown API routes
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  if (process.env.NODE_ENV !== 'production') {
    let viteMiddleware: ((req: express.Request, res: express.Response, next: express.NextFunction) => void) | null = null;
    const viteReady = import('vite')
      .then(({ createServer: createViteServer }) =>
        createViteServer({
          server: { middlewareMode: true, hmr: false },
          appType: 'spa',
        })
      )
      .then((vite) => {
        viteMiddleware = vite.middlewares;
        return vite;
      });

    app.use(async (req, res, next) => {
      try {
        if (!viteMiddleware) {
          await viteReady;
        }
        return viteMiddleware!(req, res, next);
      } catch (err) {
        return next(err);
      }
    });

    app.listen(PORT, HOST, () => {
      console.log(`Simply Campus server running on http://${HOST}:${PORT}`);
    });
    await viteReady;
  } else {
    const distPath = path.resolve(import.meta.dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });

    app.listen(PORT, HOST, () => {
      console.log(`Simply Campus server running on http://${HOST}:${PORT}`);
    });
  }
}

startServer().catch((err) => {
  console.error('Failed to start Simply Campus server:', err);
  process.exit(1);
});
