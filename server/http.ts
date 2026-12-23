import type { Request, Response, NextFunction, RequestHandler } from 'express';

/** Wraps an async route so thrown errors reach the error handler (Express 4). */
export const ah =
  (fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>): RequestHandler =>
  (req, res, next) => {
    fn(req, res, next).catch(next);
  };

export const badRequest = (res: Response, error: string) => res.status(400).json({ error });

/** Trimmed string, or '' when missing / not a string. */
export const str = (v: unknown, max = 10_000): string =>
  typeof v === 'string' ? v.trim().slice(0, max) : '';

/** Trimmed string, or undefined when empty. */
export const optStr = (v: unknown, max = 10_000): string | undefined => {
  const s = str(v, max);
  return s ? s : undefined;
};

export const strList = (v: unknown, maxItems = 100): string[] =>
  Array.isArray(v)
    ? v
        .filter((x): x is string => typeof x === 'string')
        .map((x) => x.trim())
        .filter(Boolean)
        .slice(0, maxItems)
    : [];

/**
 * Small in-memory rate limiter (per IP, fixed window). Enough for a single Node
 * process; slows down password guessing on the login and signup forms.
 */
export function rateLimit({
  windowMs,
  max,
  message,
  onlyFailures = false,
}: {
  windowMs: number;
  max: number;
  message: string;
  /** Count only requests that end in an error (e.g. wrong password), so a shared campus IP isn't locked out by normal use */
  onlyFailures?: boolean;
}): RequestHandler {
  const hits = new Map<string, { count: number; resetAt: number }>();
  setInterval(() => {
    const now = Date.now();
    for (const [key, v] of hits) if (v.resetAt <= now) hits.delete(key);
  }, windowMs).unref();

  return (req, res, next) => {
    // Signed-in requests count per account: many students on one campus Wi-Fi share an IP
    const key = req.user ? `user:${req.user.id}` : `ip:${req.ip || 'unknown'}`;
    const now = Date.now();
    let entry = hits.get(key);
    if (!entry || entry.resetAt <= now) {
      entry = { count: 0, resetAt: now + windowMs };
      hits.set(key, entry);
    }
    if (entry.count >= max) {
      res.setHeader('Retry-After', Math.ceil((entry.resetAt - now) / 1000));
      return res.status(429).json({ error: message });
    }
    entry.count += 1;
    if (onlyFailures) {
      const counted = entry;
      res.on('finish', () => {
        if (res.statusCode < 400) counted.count = Math.max(0, counted.count - 1);
      });
    }
    next();
  };
}
