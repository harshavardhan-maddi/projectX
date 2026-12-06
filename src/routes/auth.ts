import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { Router } from 'express';
import { and, count, eq, gt } from 'drizzle-orm';
import { db } from '../db/index.ts';
import {
  activityLogs,
  notifications,
  supportRequests,
  userProfiles,
  userSessions,
  users,
} from '../db/schema.ts';
import { adminAuth } from '../lib/firebase-admin.ts';
import {
  AuthRequest,
  hashToken,
  loadUserById,
  optionalAuth,
  requireAuth,
} from '../middleware/auth.ts';
import {
  isValidEmail,
  isValidMobileNumber,
  sanitizeText,
  validatePasswordStrength,
} from '../utils/validation.ts';

const router = Router();

async function createSessionForUser(userId: number, rememberMe: boolean) {
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashToken(rawToken);
  const ttlMs = (rememberMe ? 30 : 1) * 24 * 60 * 60 * 1000;
  const expiresAt = new Date(Date.now() + ttlMs);

  await db.insert(userSessions).values({
    userId,
    tokenHash,
    expiresAt,
  });

  return { rawToken, expiresAt, ttlMs };
}

function isHttpsRequest(req: any): boolean {
  const proto = String(req.headers?.['x-forwarded-proto'] || '').toLowerCase();
  return Boolean(req.secure || proto.includes('https'));
}

function setSessionCookie(req: any, res: any, rawToken: string, maxAgeMs: number) {
  const https = isHttpsRequest(req);
  res.cookie('sc_session', rawToken, {
    httpOnly: true,
    sameSite: https ? 'none' : 'lax',
    secure: https,
    maxAge: maxAgeMs,
    path: '/',
  });
}

router.get('/me', optionalAuth, async (req: AuthRequest, res) => {
  try {
    if (!req.currentUser) {
      return res.json({ user: null, unreadNotifications: 0 });
    }
    const unread = await db
      .select({ value: count() })
      .from(notifications)
      .where(and(eq(notifications.userId, req.currentUser.id), eq(notifications.isRead, false)));

    return res.json({
      user: req.currentUser,
      unreadNotifications: unread[0]?.value || 0,
    });
  } catch (error) {
    console.error('Error loading session user:', error);
    return res.status(500).json({ error: 'Unable to load session.' });
  }
});

router.post('/register', async (req, res) => {
  try {
    const fullName = sanitizeText(String(req.body.fullName || ''), 120);
    const collegeName = sanitizeText(String(req.body.collegeName || ''), 160);
    const rollNumber = sanitizeText(String(req.body.rollNumber || ''), 60).toUpperCase();
    const department = sanitizeText(String(req.body.department || ''), 120);
    const email = sanitizeText(String(req.body.email || ''), 160).toLowerCase();
    const mobileNumber = sanitizeText(String(req.body.mobileNumber || ''), 30);
    const password = String(req.body.password || '');
    const confirmPassword = String(req.body.confirmPassword || '');

    if (!fullName || !collegeName || !rollNumber || !department || !email || !mobileNumber) {
      return res.status(400).json({ error: 'All registration fields are required.' });
    }
    if (!isValidEmail(email)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }
    if (!isValidMobileNumber(mobileNumber)) {
      return res.status(400).json({ error: 'Please enter a valid 10 to 15 digit mobile number.' });
    }
    const pwCheck = validatePasswordStrength(password);
    if (!pwCheck.valid) {
      return res.status(400).json({ error: pwCheck.reason });
    }
    if (password !== confirmPassword) {
      return res.status(400).json({ error: 'Passwords do not match.' });
    }

    const existingEmail = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, email))
      .limit(1);
    if (existingEmail.length) {
      return res.status(409).json({ error: 'An account with this email ID already exists.' });
    }

    const existingRoll = await db
      .select({ id: userProfiles.id })
      .from(userProfiles)
      .where(eq(userProfiles.rollNumber, rollNumber))
      .limit(1);
    if (existingRoll.length) {
      return res.status(409).json({ error: 'This roll number is already registered on Simply Campus.' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const verificationToken = crypto.randomBytes(16).toString('hex');
    const uid = `sc-${crypto.randomUUID()}`;

    const [created] = await db
      .insert(users)
      .values({
        uid,
        email,
        passwordHash,
        role: 'student',
        status: 'active',
        emailVerified: false,
        verificationToken,
        authProvider: 'email',
        lastLoginAt: new Date(),
      })
      .returning();

    await db.insert(userProfiles).values({
      userId: created.id,
      fullName,
      collegeName,
      rollNumber,
      department,
      mobileNumber,
      showEmail: false,
      showMobile: false,
      showRollNumber: true,
    });

    await db.insert(notifications).values({
      userId: created.id,
      type: 'announcement',
      title: 'Welcome to Simply Campus',
      message: 'Verify your email in Settings and publish your first campus innovation.',
      isRead: false,
    });

    await db.insert(activityLogs).values({
      actorId: created.id,
      action: 'user_registered',
      targetType: 'user',
      targetId: String(created.id),
      metadata: { collegeName, department },
    });

    const { rawToken, ttlMs } = await createSessionForUser(created.id, true);
    setSessionCookie(req, res, rawToken, ttlMs);

    const fullUser = await loadUserById(created.id);
    return res.status(201).json({
      user: fullUser,
      sessionToken: rawToken,
      verificationToken,
    });
  } catch (error) {
    console.error('Registration error:', error);
    return res.status(500).json({ error: 'Registration failed. Please try again.' });
  }
});

router.post('/login', async (req, res) => {
  try {
    const email = sanitizeText(String(req.body.email || ''), 160).toLowerCase();
    const password = String(req.body.password || '');
    const rememberMe = Boolean(req.body.rememberMe);

    if (!isValidEmail(email) || !password) {
      return res.status(400).json({ error: 'Please enter a valid email and password.' });
    }

    const found = await db.select().from(users).where(eq(users.email, email)).limit(1);
    const userRow = found[0];
    if (!userRow || !userRow.passwordHash) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    if (userRow.status === 'suspended') {
      return res.status(403).json({
        error: 'This account is currently suspended. Please contact an administrator.',
      });
    }

    const valid = await bcrypt.compare(password, userRow.passwordHash);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    await db
      .update(users)
      .set({ lastLoginAt: new Date(), updatedAt: new Date() })
      .where(eq(users.id, userRow.id));

    const { rawToken, ttlMs } = await createSessionForUser(userRow.id, rememberMe);
    setSessionCookie(req, res, rawToken, ttlMs);

    const fullUser = await loadUserById(userRow.id);
    return res.json({ user: fullUser, sessionToken: rawToken });
  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({ error: 'Unable to sign in right now.' });
  }
});

router.post('/google', async (req, res) => {
  try {
    const idToken = String(req.body.idToken || '');
    if (!idToken) {
      return res.status(400).json({ error: 'Missing Google authentication token.' });
    }

    const decoded = await adminAuth.verifyIdToken(idToken);
    const email = (decoded.email || '').toLowerCase();
    if (!email) {
      return res.status(400).json({ error: 'Google account email is required.' });
    }

    const existingByEmail = await db
      .select()
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    let userId: number;
    if (existingByEmail.length) {
      if (existingByEmail[0].status === 'suspended') {
        return res.status(403).json({ error: 'This account has been suspended.' });
      }
      userId = existingByEmail[0].id;
      await db
        .update(users)
        .set({
          emailVerified: true,
          lastLoginAt: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(users.id, userId));
    } else {
      const [upserted] = await db
        .insert(users)
        .values({
          uid: decoded.uid,
          email,
          role: 'student',
          status: 'active',
          emailVerified: Boolean(decoded.email_verified ?? true),
          authProvider: 'google',
          lastLoginAt: new Date(),
        })
        .onConflictDoUpdate({
          target: users.uid,
          set: {
            email,
            lastLoginAt: new Date(),
            updatedAt: new Date(),
          },
        })
        .returning();

      userId = upserted.id;
      const existingProfile = await db
        .select({ id: userProfiles.id })
        .from(userProfiles)
        .where(eq(userProfiles.userId, userId))
        .limit(1);

      if (!existingProfile.length) {
        await db.insert(userProfiles).values({
          userId,
          fullName: sanitizeText(decoded.name || email.split('@')[0], 120),
          avatarUrl: decoded.picture || '',
          collegeName: '',
          department: '',
          mobileNumber: '',
          showEmail: false,
          showMobile: false,
          showRollNumber: true,
        });
      }
    }

    const { rawToken, ttlMs } = await createSessionForUser(userId, true);
    setSessionCookie(req, res, rawToken, ttlMs);

    const fullUser = await loadUserById(userId);
    return res.json({ user: fullUser, sessionToken: rawToken });
  } catch (error) {
    console.error('Google sign-in verification error:', error);
    return res.status(401).json({ error: 'Google sign-in verification failed.' });
  }
});

router.post('/logout', async (req, res) => {
  const https = isHttpsRequest(req);
  const cookieOpts = {
    path: '/',
    sameSite: (https ? 'none' : 'lax') as 'none' | 'lax',
    secure: https,
  };
  try {
    const cookieToken = req.cookies?.sc_session as string | undefined;
    const authHeader = req.headers.authorization;
    const bearerToken =
      authHeader && authHeader.startsWith('Bearer sc_tok_')
        ? authHeader.slice('Bearer sc_tok_'.length).trim()
        : '';
    const token = cookieToken || bearerToken;
    if (token) {
      await db.delete(userSessions).where(eq(userSessions.tokenHash, hashToken(token)));
    }
    res.clearCookie('sc_session', cookieOpts);
    return res.json({ ok: true });
  } catch (error) {
    console.error('Logout error:', error);
    res.clearCookie('sc_session', cookieOpts);
    return res.json({ ok: true });
  }
});

router.post('/verify-email', optionalAuth, async (req: AuthRequest, res) => {
  try {
    const token = sanitizeText(String(req.body.token || ''), 128);
    if (token) {
      const found = await db
        .select()
        .from(users)
        .where(eq(users.verificationToken, token))
        .limit(1);
      if (!found.length) {
        return res.status(400).json({ error: 'Invalid or expired verification token.' });
      }
      await db
        .update(users)
        .set({ emailVerified: true, verificationToken: null, updatedAt: new Date() })
        .where(eq(users.id, found[0].id));
      return res.json({ ok: true, message: 'Email address verified successfully.' });
    }

    if (req.currentUser) {
      await db
        .update(users)
        .set({ emailVerified: true, verificationToken: null, updatedAt: new Date() })
        .where(eq(users.id, req.currentUser.id));
      const updated = await loadUserById(req.currentUser.id);
      return res.json({ ok: true, user: updated, message: 'Email address verified.' });
    }

    return res.status(400).json({ error: 'Verification token is required.' });
  } catch (error) {
    console.error('Email verification error:', error);
    return res.status(500).json({ error: 'Unable to verify email.' });
  }
});

router.post('/forgot-password', async (req, res) => {
  try {
    const email = sanitizeText(String(req.body.email || ''), 160).toLowerCase();
    if (!isValidEmail(email)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }

    const found = await db.select().from(users).where(eq(users.email, email)).limit(1);
    if (!found.length) {
      return res.json({
        ok: true,
        message: 'If an account matches this email, recovery instructions have been issued.',
      });
    }

    const resetCode = crypto.randomBytes(4).toString('hex').toUpperCase();
    const expiresAt = new Date(Date.now() + 30 * 60 * 1000);

    await db
      .update(users)
      .set({
        resetToken: hashToken(resetCode),
        resetTokenExpiresAt: expiresAt,
        updatedAt: new Date(),
      })
      .where(eq(users.id, found[0].id));

    await db.insert(supportRequests).values({
      email,
      userId: found[0].id,
      type: 'password_recovery',
      subject: 'Self-service password recovery requested',
      message: 'Secure email-based recovery token generated (valid 30 minutes).',
      status: 'resolved',
    });

    return res.json({
      ok: true,
      message: 'Recovery code generated. Use it below to set a new password.',
      recoveryCode: resetCode,
    });
  } catch (error) {
    console.error('Forgot password error:', error);
    return res.status(500).json({ error: 'Unable to process recovery request.' });
  }
});

router.post('/reset-password', async (req, res) => {
  try {
    const email = sanitizeText(String(req.body.email || ''), 160).toLowerCase();
    const code = sanitizeText(String(req.body.code || ''), 32).toUpperCase();
    const newPassword = String(req.body.newPassword || '');
    const confirmPassword = String(req.body.confirmPassword || '');

    if (!isValidEmail(email) || !code) {
      return res.status(400).json({ error: 'Email and recovery code are required.' });
    }

    const pwCheck = validatePasswordStrength(newPassword);
    if (!pwCheck.valid) {
      return res.status(400).json({ error: pwCheck.reason });
    }
    if (newPassword !== confirmPassword) {
      return res.status(400).json({ error: 'Passwords do not match.' });
    }

    const found = await db
      .select()
      .from(users)
      .where(
        and(
          eq(users.email, email),
          eq(users.resetToken, hashToken(code)),
          gt(users.resetTokenExpiresAt, new Date())
        )
      )
      .limit(1);

    if (!found.length) {
      return res.status(400).json({ error: 'Invalid or expired recovery code.' });
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);
    await db
      .update(users)
      .set({
        passwordHash,
        resetToken: null,
        resetTokenExpiresAt: null,
        updatedAt: new Date(),
      })
      .where(eq(users.id, found[0].id));

    await db.delete(userSessions).where(eq(userSessions.userId, found[0].id));

    return res.json({
      ok: true,
      message: 'Password has been reset. You can now sign in with your new password.',
    });
  } catch (error) {
    console.error('Reset password error:', error);
    return res.status(500).json({ error: 'Failed to reset password.' });
  }
});

router.post('/change-password', requireAuth, async (req: AuthRequest, res) => {
  try {
    const currentPassword = String(req.body.currentPassword || '');
    const newPassword = String(req.body.newPassword || '');
    const confirmPassword = String(req.body.confirmPassword || '');

    const pwCheck = validatePasswordStrength(newPassword);
    if (!pwCheck.valid) {
      return res.status(400).json({ error: pwCheck.reason });
    }
    if (newPassword !== confirmPassword) {
      return res.status(400).json({ error: 'Passwords do not match.' });
    }

    const userRow = await db
      .select()
      .from(users)
      .where(eq(users.id, req.currentUser!.id))
      .limit(1);

    if (userRow[0]?.passwordHash) {
      const ok = await bcrypt.compare(currentPassword, userRow[0].passwordHash);
      if (!ok) {
        return res.status(400).json({ error: 'Current password is incorrect.' });
      }
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);
    await db
      .update(users)
      .set({ passwordHash, updatedAt: new Date() })
      .where(eq(users.id, req.currentUser!.id));

    return res.json({ ok: true, message: 'Password updated successfully.' });
  } catch (error) {
    console.error('Change password error:', error);
    return res.status(500).json({ error: 'Unable to update password.' });
  }
});

export default router;
