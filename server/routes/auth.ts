import { randomUUID } from 'node:crypto';
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { queryOne, execute, type Row } from '../db.js';
import { githubProfileUrl, linkedinProfileUrl, webUrl } from '../../src/types/links.js';
import { toUser } from '../mappers.js';
import { deviceName, sendSigninAlert } from '../signin-alert.js';
import { defaultInnovatorAvatar, isInnovatorAvatar } from '../../src/types/avatars.js';
import {
  newId,
  setSessionCookie,
  clearSessionCookie,
  requireAuth,
  logActivity,
  notify,
} from '../auth.js';
import { ah, badRequest, str, optStr, rateLimit } from '../http.js';

/** Date of the Privacy Policy now shown at signup (src/pages/PrivacyPolicyPage.tsx) */
const PRIVACY_POLICY_VERSION = '2026-12-26';

export const MIN_PASSWORD = 8;

export const authRouter = Router();


const getUserRow = (id: string) => queryOne<Row>('SELECT * FROM users WHERE id = ?', [id]);

authRouter.get(
  '/me',
  ah(async (req, res) => {
    const row = req.user ? await getUserRow(req.user.id) : undefined;
    res.json({ user: row ? toUser(row) : null });
  }),
);

// Valid bcrypt hash of a random string; used only to keep login timing constant
const DUMMY_HASH = bcrypt.hashSync(randomUUID(), 12);

// Failed sign-ins / password checks: 10 per 15 minutes per IP
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  onlyFailures: true,
  message: 'Too many failed attempts. Please wait 15 minutes and try again.',
});

// Account creation: generous, since a whole class may register from one campus IP
const signupLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 200,
  message: 'Too many sign-ups from this network. Please try again later.',
});

authRouter.post(
  '/login',
  authLimiter,
  ah(async (req, res) => {
    // One field: innovators type their email, admin / college / department logins type their login ID
    const identifier = str(req.body.identifier ?? req.body.email, 255);
    const password = typeof req.body.password === 'string' ? req.body.password : '';
    if (!identifier || !password) return badRequest(res, 'Please enter your email or login ID and your password');

    const row = identifier.includes('@')
      ? await queryOne<Row>("SELECT * FROM users WHERE email = ? AND role = 'student'", [identifier.toLowerCase()])
      : await queryOne<Row>("SELECT * FROM users WHERE login_id = ? AND role <> 'student'", [identifier.toUpperCase()]);
    // Compare against a dummy hash for unknown accounts so response time doesn't reveal which exist
    const ok = await bcrypt.compare(password, row?.password_hash ?? DUMMY_HASH);
    if (!row || !ok) return res.status(401).json({ error: 'Incorrect login details.' });

    if (row.status === 'suspended') {
      return res.status(403).json({
        error: 'This account has been suspended by the platform administrator. Contact support for assistance.',
      });
    }

    setSessionCookie(res, row.id);
    await logActivity(row as any, 'Logged in', deviceName(String(req.headers['user-agent'] ?? '')), req.ip);
    // "Signed in successfully" with the device, time and place (in the background)
    sendSigninAlert(row as any, req);
    res.json({ user: toUser(row) });
  }),
);

authRouter.post(
  '/signup',
  signupLimiter,
  ah(async (req, res) => {
    const b = req.body ?? {};
    const name = str(b.name, 150);
    const email = str(b.email, 255).toLowerCase();
    const collegeId = str(b.collegeId, 64);
    const departmentId = str(b.departmentId, 64);
    const rollNumber = str(b.rollNumber, 100).toUpperCase();
    const mobile = optStr(b.mobile, 30);
    const githubUrl = githubProfileUrl(str(b.githubUrl, 300));
    const linkedinRaw = str(b.linkedinUrl, 300);
    const linkedinUrl = linkedinRaw ? linkedinProfileUrl(linkedinRaw) : null;
    const password = typeof b.password === 'string' ? b.password : '';

    if (!name || !email || !collegeId || !departmentId || !rollNumber || !password) {
      return badRequest(res, 'Please fill in all required fields');
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return badRequest(res, 'Please enter a valid email address');
    if (!githubUrl) return badRequest(res, GITHUB_HELP);
    if (linkedinRaw && !linkedinUrl) return badRequest(res, LINKEDIN_HELP);
    if (b.acceptedPrivacy !== true) return badRequest(res, 'Please read and accept the Privacy Policy to create an account.');
    if (password.length < MIN_PASSWORD) {
      return badRequest(res, `Password must be at least ${MIN_PASSWORD} characters`);
    }

    // Only colleges and departments created by the administrator are accepted
    const dept = await queryOne<Row>(
      `SELECT d.id, d.name AS department_name, c.id AS college_id, c.name AS college_name
       FROM departments d JOIN colleges c ON c.id = d.college_id
       WHERE d.id = ? AND c.id = ?`,
      [departmentId, collegeId],
    );
    if (!dept) return badRequest(res, 'Please choose your college and a department from that college.');

    if (await queryOne('SELECT id FROM users WHERE email = ?', [email])) {
      return res.status(409).json({ error: 'An account with this email address already exists' });
    }
    if (await queryOne('SELECT id FROM users WHERE college_id = ? AND roll_number = ?', [collegeId, rollNumber])) {
      return res.status(409).json({ error: 'An account with this roll number already exists for this college' });
    }

    const id = newId('user');
    const hash = await bcrypt.hash(password, 12);
    await execute(
      `INSERT INTO users (id, email, password_hash, name, college_id, department_id, college, department,
         roll_number, mobile, github_url, linkedin_url, bio, avatar_url, role)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'student')`,
      [
        id,
        email,
        hash,
        name,
        dept.college_id,
        dept.id,
        dept.college_name,
        dept.department_name,
        rollNumber,
        mobile ?? null,
        githubUrl,
        linkedinUrl,
        "Innovative student explorer building tomorrow's solutions.",
        defaultInnovatorAvatar(id),
      ],
    );

    await notify(id, {
      title: 'Welcome to ProjectX!',
      message: 'Your account is ready. Discover college innovations or publish your own project.',
      type: 'system',
      link: '/dashboard',
    });
    await logActivity({ id, name }, 'Signed up as new innovator', `${dept.college_name} / ${dept.department_name}`, req.ip);
    // A record of the consent, with the version of the policy they agreed to
    await logActivity({ id, name }, 'Accepted the Privacy Policy', `Version ${PRIVACY_POLICY_VERSION}`, req.ip);

    setSessionCookie(res, id);
    res.status(201).json({ user: toUser((await getUserRow(id))!) });
  }),
);

// Delete my own account, after re-entering the password. Everything that belongs to it
// (innovations, stars, comments, chats, connections, notifications) is deleted with it.
authRouter.post(
  '/me/delete',
  authLimiter,
  requireAuth,
  ah(async (req, res) => {
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const row = await getUserRow(req.user!.id);
    if (!row) return res.status(404).json({ error: 'Account not found.' });
    if (row.role === 'admin') {
      return res.status(403).json({ error: 'The admin account cannot be deleted: ProjectX needs an administrator.' });
    }
    if (!password || !(await bcrypt.compare(password, row.password_hash))) {
      return res.status(401).json({ error: 'Password is incorrect.' });
    }
    await execute('DELETE FROM users WHERE id = ?', [row.id]);
    // The log keeps the name only: the account itself is gone
    await logActivity({ id: null, name: row.name }, 'Deleted their own account', row.role === 'student' ? 'innovator' : `${row.role} login`, req.ip);
    clearSessionCookie(res);
    res.json({ ok: true });
  }),
);

authRouter.post('/logout', async (req, res) => {
  if (req.user) await logActivity(req.user, 'Logged out', '', req.ip);
  clearSessionCookie(res);
  res.json({ ok: true });
});

authRouter.post(
  '/forgot-password',
  ah(async (req, res) => {
    const email = str(req.body?.email).toLowerCase();
    if (!email) return badRequest(res, 'Please enter your registered email ID');
    // Always the same answer, so this form can't be used to check who has an account.
    // No email service is configured: the admin resets passwords from the Administrator Panel.
    res.json({
      message:
        'Password resets are handled by the platform administrator. Please contact your college or the ProjectX administrator to have your password reset.',
    });
  }),
);

// ---- Own profile -------------------------------------------------------------

const GITHUB_HELP = 'Please enter your GitHub profile, like https://github.com/your-username.';
const LINKEDIN_HELP = 'Please enter your LinkedIn profile, like https://www.linkedin.com/in/your-name, or leave it empty.';

const PROFILE_FIELDS: Record<string, string> = {
  bio: 'bio',
  avatarUrl: 'avatar_url',
  linkedinUrl: 'linkedin_url',
  githubUrl: 'github_url',
  portfolioUrl: 'portfolio_url',
  mobile: 'mobile',
  name: 'name',
};

authRouter.patch(
  '/me',
  requireAuth,
  ah(async (req, res) => {
    if ('avatarUrl' in (req.body ?? {}) && req.user!.role !== 'student') {
      return res.status(403).json({ error: 'Only innovators can change their avatar. This account uses the logo of its login type.' });
    }
    if ('avatarUrl' in (req.body ?? {}) && !isInnovatorAvatar(req.body.avatarUrl)) {
      return badRequest(res, 'Please choose one of the avatars shown.');
    }
    const sets: string[] = [];
    const params: unknown[] = [];
    for (const [key, column] of Object.entries(PROFILE_FIELDS)) {
      if (key in (req.body ?? {})) {
        let value = optStr(req.body[key]);
        if (key === 'name' && !value) return badRequest(res, 'Name cannot be empty');
        // Links are shown to everyone: only real profile / web addresses
        if (key === 'githubUrl') {
          if (!value && req.user!.role === 'student') return badRequest(res, 'Innovators need a GitHub profile. ' + GITHUB_HELP);
          if (value && !(value = githubProfileUrl(value) ?? undefined)) return badRequest(res, GITHUB_HELP);
        }
        if (key === 'linkedinUrl' && value && !(value = linkedinProfileUrl(value) ?? undefined)) return badRequest(res, LINKEDIN_HELP);
        if (key === 'portfolioUrl' && value && !webUrl(value)) return badRequest(res, 'Portfolio URL must start with http:// or https://');
        sets.push(`${column} = ?`);
        params.push(value ?? null);
      }
    }
    if (sets.length) {
      await execute(`UPDATE users SET ${sets.join(', ')} WHERE id = ?`, [...params, req.user!.id]);
    }
    res.json({ user: toUser((await getUserRow(req.user!.id))!) });
  }),
);

authRouter.put(
  '/me/privacy',
  requireAuth,
  ah(async (req, res) => {
    const b = req.body ?? {};
    await execute('UPDATE users SET show_email = ?, show_mobile = ?, show_roll_number = ? WHERE id = ?', [
      b.showEmail ? 1 : 0,
      b.showMobile ? 1 : 0,
      b.showRollNumber ? 1 : 0,
      req.user!.id,
    ]);
    res.json({ user: toUser((await getUserRow(req.user!.id))!) });
  }),
);

authRouter.put(
  '/me/password',
  authLimiter,
  requireAuth,
  ah(async (req, res) => {
    const current = typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
    const next = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';
    if (next.length < MIN_PASSWORD) {
      return badRequest(res, `New password must be at least ${MIN_PASSWORD} characters`);
    }
    const row = (await getUserRow(req.user!.id))!;
    if (!(await bcrypt.compare(current, row.password_hash))) {
      return res.status(401).json({ error: 'Current password is incorrect.' });
    }
    await execute('UPDATE users SET password_hash = ? WHERE id = ?', [await bcrypt.hash(next, 12), row.id]);
    await logActivity(req.user, 'Changed password', '', req.ip);
    res.json({ ok: true });
  }),
);
