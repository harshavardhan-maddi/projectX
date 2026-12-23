import type { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { randomUUID } from 'node:crypto';
import { config } from './config.js';
import { queryOne, execute, type Row } from './db.js';
import { pushLater } from './push.js';

export type UserRole = 'student' | 'department' | 'college' | 'admin';

export interface AuthUser {
  id: string;
  name: string;
  role: UserRole;
  status: 'active' | 'suspended';
  collegeId: string | null;
  departmentId: string | null;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export const newId = (prefix: string) => `${prefix}-${randomUUID()}`;

export function setSessionCookie(res: Response, userId: string) {
  const token = jwt.sign({ sub: userId }, config.auth.jwtSecret, {
    expiresIn: `${config.auth.sessionDays}d`,
  });
  res.cookie(config.auth.cookieName, token, {
    httpOnly: true, // not readable from JavaScript
    secure: config.isProduction, // HTTPS only on the live site
    sameSite: 'lax',
    maxAge: config.auth.sessionDays * 24 * 60 * 60 * 1000,
    path: '/',
  });
}

export function clearSessionCookie(res: Response) {
  res.clearCookie(config.auth.cookieName, { path: '/' });
}

/**
 * Reads the session cookie on every request. Looks the user up fresh each
 * time so a suspension or role change takes effect immediately.
 */
export async function loadUser(req: Request, _res: Response, next: NextFunction) {
  const token = req.cookies?.[config.auth.cookieName];
  if (!token) return next();
  try {
    const payload = jwt.verify(token, config.auth.jwtSecret) as { sub: string };
    const row = await queryOne<Row>(
      'SELECT id, name, role, status, college_id, department_id FROM users WHERE id = ?',
      [payload.sub],
    );
    if (row && row.status === 'active') {
      req.user = {
        id: row.id,
        name: row.name,
        role: row.role,
        status: row.status,
        collegeId: row.college_id ?? null,
        departmentId: row.department_id ?? null,
      };
    }
  } catch {
    // Invalid or expired token: treat as signed out
  }
  next();
}

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  if (!req.user) return res.status(401).json({ error: 'Please sign in to continue.' });
  next();
}

export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if (!req.user) return res.status(401).json({ error: 'Please sign in to continue.' });
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Administrator access required.' });
  next();
}

/** Innovator-only actions: publishing, liking, saving, recommending, reporting. */
export function requireStudent(req: Request, res: Response, next: NextFunction) {
  if (!req.user) return res.status(401).json({ error: 'Please sign in to continue.' });
  if (req.user.role !== 'student') {
    return res.status(403).json({ error: 'Only registered innovators can do this.' });
  }
  next();
}

/** College and department logins: read-only view of their own institution. */
export function requireInstitution(req: Request, res: Response, next: NextFunction) {
  if (!req.user) return res.status(401).json({ error: 'Please sign in to continue.' });
  if (req.user.role !== 'college' && req.user.role !== 'department') {
    return res.status(403).json({ error: 'College or department login required.' });
  }
  next();
}

export async function logActivity(
  user: { id?: string | null; name: string } | undefined,
  action: string,
  details = '',
  ip?: string,
) {
  try {
    await execute(
      'INSERT INTO activity_logs (id, user_id, user_name, action, details, ip_address) VALUES (?, ?, ?, ?, ?, ?)',
      [newId('log'), user?.id ?? null, user?.name ?? 'System', action, details, ip ?? null],
    );
  } catch (err) {
    console.error('Failed to write activity log', err);
  }
}

export async function notify(
  userId: string,
  n: { title: string; message: string; type: string; link?: string },
) {
  await execute(
    'INSERT INTO notifications (id, user_id, title, message, type, link) VALUES (?, ?, ?, ?, ?, ?)',
    [newId('notif'), userId, n.title, n.message, n.type, n.link ?? null],
  );
  // Also on their phone or computer, if they turned device notifications on
  pushLater(userId, { title: n.title, body: n.message, url: n.link ?? '/notifications', tag: n.type });
}
