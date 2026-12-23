import { Router } from 'express';
import { requireAuth, type AuthUser } from '../auth.js';
import { ah, badRequest, str, rateLimit } from '../http.js';
import { answerAdmin, answerInnovator } from '../sarva/brain.js';
import type { PlannedChange } from '../sarva/data.js';

/**
 * Sarva, ProjectX's assistant. No AI model: it answers with rules over the
 * database (server/sarva/brain.ts), so it costs nothing to run.
 *  - Innovators: public information only, read-only.
 *  - Admin: also makes changes, each one only after the admin presses Confirm.
 */

const PENDING_TTL_MS = 10 * 60_000;

/** The admin's change waiting for Confirm, kept here so the browser can't alter it */
const pending = new Map<string, { plan: PlannedChange; expires: number }>();
setInterval(() => {
  const now = Date.now();
  for (const [id, p] of pending) if (p.expires < now) pending.delete(id);
}, 60_000).unref();

const roleOf = (u: AuthUser) => (u.role === 'admin' ? 'admin' : u.role === 'student' ? 'student' : null);

export const sarvaRouter = Router();
sarvaRouter.use(requireAuth);

sarvaRouter.get('/status', (req, res) => {
  const role = roleOf(req.user!);
  res.json({ available: !!role, role });
});

/** Body: { message } for a question or command, or { approve: true|false } for a waiting change */
sarvaRouter.post(
  '/',
  rateLimit({ windowMs: 60_000, max: 40, message: 'You are asking Sarva very fast. Please wait a moment.' }),
  ah(async (req, res) => {
    const user = req.user!;
    const role = roleOf(user);
    if (!role) return res.status(403).json({ error: 'Sarva is available to innovators and the admin.' });

    const message = str(req.body?.message, 1_000);
    const approve = typeof req.body?.approve === 'boolean' ? (req.body.approve as boolean) : undefined;

    if (approve !== undefined) {
      const p = pending.get(user.id);
      pending.delete(user.id);
      if (!p || p.expires < Date.now() || role !== 'admin') {
        return res.status(409).json({ error: 'That change is no longer waiting. Please ask again.' });
      }
      if (!approve) return res.json({ reply: 'Cancelled. Nothing was changed.' });
      try {
        return res.json({ reply: await p.plan.run(), changed: true });
      } catch (err) {
        console.error('Sarva change failed:', err);
        return res.status(500).json({ error: 'The change failed. Nothing more was done. Please try again.' });
      }
    }

    if (!message) return badRequest(res, 'Please write a message.');
    pending.delete(user.id); // a new message cancels a change still waiting

    const answer = role === 'admin' ? await answerAdmin(message, user) : await answerInnovator(message, user);
    if (answer.plan) {
      pending.set(user.id, { plan: answer.plan, expires: Date.now() + PENDING_TTL_MS });
    }
    res.json({
      reply: answer.reply,
      choices: answer.choices,
      pending: answer.plan ? { actions: [{ summary: answer.plan.summary, danger: answer.plan.danger }] } : undefined,
    });
  }),
);
