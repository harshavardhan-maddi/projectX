import crypto from 'crypto';
import { Request, Response, NextFunction } from 'express';
import { and, eq, gt } from 'drizzle-orm';
import { db } from '../db/index.ts';
import { adminUsers, userProfiles, userSessions, users } from '../db/schema.ts';
import { adminAuth } from '../lib/firebase-admin.ts';

export interface CurrentUser {
  id: number;
  uid: string;
  email: string;
  role: 'student' | 'admin';
  status: 'active' | 'suspended';
  emailVerified: boolean;
  authProvider: string;
  profile: {
    fullName: string;
    collegeName: string;
    rollNumber: string | null;
    department: string;
    mobileNumber: string;
    avatarUrl: string;
    bio: string;
    linkedinUrl: string;
    githubUrl: string;
    portfolioUrl: string;
    showEmail: boolean;
    showMobile: boolean;
    showRollNumber: boolean;
  };
}

export interface AuthRequest extends Request {
  currentUser?: CurrentUser;
}

export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export async function loadUserById(userId: number): Promise<CurrentUser | null> {
  const rows = await db
    .select({
      user: users,
      profile: userProfiles,
    })
    .from(users)
    .leftJoin(userProfiles, eq(users.id, userProfiles.userId))
    .where(eq(users.id, userId))
    .limit(1);

  if (!rows.length) return null;
  const { user, profile } = rows[0];
  return {
    id: user.id,
    uid: user.uid,
    email: user.email,
    role: user.role === 'admin' ? 'admin' : 'student',
    status: user.status === 'suspended' ? 'suspended' : 'active',
    emailVerified: user.emailVerified,
    authProvider: user.authProvider,
    profile: {
      fullName: profile?.fullName || user.email.split('@')[0],
      collegeName: profile?.collegeName || '',
      rollNumber: profile?.rollNumber || null,
      department: profile?.department || '',
      mobileNumber: profile?.mobileNumber || '',
      avatarUrl: profile?.avatarUrl || '',
      bio: profile?.bio || '',
      linkedinUrl: profile?.linkedinUrl || '',
      githubUrl: profile?.githubUrl || '',
      portfolioUrl: profile?.portfolioUrl || '',
      showEmail: profile?.showEmail ?? false,
      showMobile: profile?.showMobile ?? false,
      showRollNumber: profile?.showRollNumber ?? true,
    },
  };
}

async function resolveUserFromRequest(req: Request): Promise<CurrentUser | null> {
  // 1. Check secure HTTP-only session cookie or sc_tok_ Bearer fallback (for cross-site iframes)
  const cookieToken = req.cookies?.sc_session as string | undefined;
  const authHeader = req.headers.authorization;
  const bearerRaw =
    authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';

  const dbSessionToken =
    cookieToken || (bearerRaw.startsWith('sc_tok_') ? bearerRaw.slice(7).trim() : '');

  if (dbSessionToken) {
    const tokenHash = hashToken(dbSessionToken);
    const sessions = await db
      .select()
      .from(userSessions)
      .where(and(eq(userSessions.tokenHash, tokenHash), gt(userSessions.expiresAt, new Date())))
      .limit(1);

    if (sessions.length) {
      return await loadUserById(sessions[0].userId);
    }
  }

  // 2. Check Authorization Bearer header (Firebase ID token)
  if (bearerRaw && !bearerRaw.startsWith('sc_tok_')) {
    try {
      const decoded = await adminAuth.verifyIdToken(bearerRaw);
      const existing = await db
        .select({ id: users.id })
        .from(users)
        .where(eq(users.uid, decoded.uid))
        .limit(1);
      if (existing.length) {
        return await loadUserById(existing[0].id);
      }
    } catch {
      return null;
    }
  }

  return null;
}

export const optionalAuth = async (req: AuthRequest, _res: Response, next: NextFunction) => {
  try {
    const user = await resolveUserFromRequest(req);
    if (user && user.status === 'active') {
      req.currentUser = user;
    }
  } catch (error) {
    console.error('Optional auth resolution error:', error);
  }
  next();
};

export const requireAuth = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const user = await resolveUserFromRequest(req);
    if (!user) {
      return res.status(401).json({ error: 'Authentication required. Please sign in.' });
    }
    if (user.status === 'suspended') {
      return res.status(403).json({
        error: 'Your account has been suspended. Contact support for assistance.',
      });
    }
    req.currentUser = user;
    return next();
  } catch (error) {
    console.error('Authentication check failed:', error);
    return res.status(401).json({ error: 'Authentication failed.' });
  }
};

export const requireAdmin = async (req: AuthRequest, res: Response, next: NextFunction) => {
  if (!req.currentUser) {
    return res.status(401).json({ error: 'Authentication required.' });
  }
  if (req.currentUser.role !== 'admin') {
    return res.status(403).json({ error: 'Administrator privileges required.' });
  }

  try {
    const adminRec = await db
      .select()
      .from(adminUsers)
      .where(eq(adminUsers.userId, req.currentUser.id))
      .limit(1);

    if (!adminRec.length) {
      return res.status(403).json({ error: 'Administrator access denied.' });
    }
    return next();
  } catch (error) {
    console.error('Admin verification failed:', error);
    return res.status(500).json({ error: 'Unable to verify administrator access.' });
  }
};
