import { Router, type Request } from 'express';
import { query, queryOne, execute, type Row } from '../db.js';
import { PROJECT_SELECT, toProject, avatarFor } from '../mappers.js';
import { newId, requireStudent, notify } from '../auth.js';
import { ah, badRequest, rateLimit } from '../http.js';
import type { ConnectionStatus, ConnectionsOverview, UserSummary } from '../../src/types/index.js';

/** Connections between innovators. Only innovators connect. */
export const connectionsRouter = Router();
connectionsRouter.use(requireStudent);

/** The two ids in sorted order: one row per pair, whoever sent the request */
const pair = (a: string, b: string) => (a < b ? [a, b] : [b, a]);

export const toSummary = (r: Row): UserSummary => ({
  id: r.id,
  name: r.name,
  college: r.college ?? '',
  department: r.department ?? '',
  avatarUrl: avatarFor(r.role, r.avatar_url, r.id),
});

const findPair = (me: string, other: string) => {
  const [low, high] = pair(me, other);
  return queryOne<Row>('SELECT * FROM connections WHERE user_low = ? AND user_high = ?', [low, high]);
};

function statusOf(row: Row | undefined, me: string): ConnectionStatus {
  if (!row) return 'none';
  if (row.status === 'accepted') return 'connected';
  return row.requester_id === me ? 'pending_sent' : 'pending_received';
}

/** Ids of everyone I am connected to */
async function connectedIds(me: string): Promise<string[]> {
  const rows = await query<Row>(
    `SELECT IF(user_low = ?, user_high, user_low) AS other FROM connections
     WHERE status = 'accepted' AND (user_low = ? OR user_high = ?)`,
    [me, me, me],
  );
  return rows.map((r) => r.other);
}

async function overview(me: string): Promise<ConnectionsOverview> {
  const rows = await query<Row>(
    `SELECT c.status, c.requester_id, c.created_at AS requested_at, c.accepted_at,
            u.id, u.name, u.college, u.department, u.avatar_url, u.role
     FROM connections c
     JOIN users u ON u.id = IF(c.user_low = ?, c.user_high, c.user_low)
     WHERE (c.user_low = ? OR c.user_high = ?) AND u.status = 'active'
     ORDER BY COALESCE(c.accepted_at, c.created_at) DESC`,
    [me, me, me],
  );
  const iso = (d: unknown) => new Date(d as string).toISOString();
  return {
    connections: rows.filter((r) => r.status === 'accepted').map((r) => ({ ...toSummary(r), since: iso(r.accepted_at ?? r.requested_at) })),
    incoming: rows
      .filter((r) => r.status === 'pending' && r.requester_id !== me)
      .map((r) => ({ ...toSummary(r), requestedAt: iso(r.requested_at) })),
    outgoing: rows
      .filter((r) => r.status === 'pending' && r.requester_id === me)
      .map((r) => ({ ...toSummary(r), requestedAt: iso(r.requested_at) })),
  };
}

/** The other innovator, or an error to send */
async function otherInnovator(req: Request): Promise<Row | { status: number; error: string }> {
  const otherId = String(req.params.userId);
  if (otherId === req.user!.id) return { status: 400, error: 'You cannot connect with yourself.' };
  const other = await queryOne<Row>("SELECT id, name, role, status FROM users WHERE id = ?", [otherId]);
  if (!other || other.role !== 'student' || other.status !== 'active') {
    return { status: 404, error: 'Innovator not found.' };
  }
  return other;
}

connectionsRouter.get(
  '/',
  ah(async (req, res) => {
    res.json(await overview(req.user!.id));
  }),
);

// People you may know: innovators you have no connection or request with, same college first
connectionsRouter.get(
  '/suggestions',
  ah(async (req, res) => {
    const me = req.user!.id;
    const rows = await query<Row>(
      `SELECT u.id, u.name, u.college, u.department, u.avatar_url, u.role
       FROM users u
       WHERE u.role = 'student' AND u.status = 'active' AND u.id <> ?
         AND NOT EXISTS (
           SELECT 1 FROM connections c
           WHERE (c.user_low = u.id AND c.user_high = ?) OR (c.user_high = u.id AND c.user_low = ?)
         )
       ORDER BY (u.college_id <=> ?) DESC, u.created_at DESC
       LIMIT 12`,
      [me, me, me, req.user!.collegeId],
    );
    res.json(rows.map(toSummary));
  }),
);

/**
 * Find innovators to add as team mates. A full email address matches exactly
 * (emails are not searchable by parts, so they stay private); anything else
 * matches names. My connections come first. Never returns emails.
 */
const searchLimit = rateLimit({ windowMs: 60_000, max: 60, message: 'Too many searches. Please wait a minute.' });
connectionsRouter.get(
  '/search',
  searchLimit,
  ah(async (req, res) => {
    const me = req.user!.id;
    const q = String(req.query.q ?? '').trim().slice(0, 120);
    if (q.length < 2) return res.json([]);
    const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(q);
    const where = isEmail ? 'LOWER(u.email) = LOWER(?)' : "u.name LIKE CONCAT('%', ?, '%')";
    const like = isEmail ? q : q.replace(/[\\%_]/g, (c) => `\\${c}`);
    const rows = await query<Row>(
      `SELECT u.id, u.name, u.college, u.department, u.avatar_url, u.role,
              EXISTS (SELECT 1 FROM connections c WHERE c.status = 'accepted'
                      AND ((c.user_low = u.id AND c.user_high = ?) OR (c.user_high = u.id AND c.user_low = ?))) AS connected
       FROM users u
       WHERE u.role = 'student' AND u.status = 'active' AND u.id <> ? AND ${where}
       ORDER BY connected DESC, (u.college_id <=> ?) DESC, u.name
       LIMIT 10`,
      [me, me, me, like, req.user!.collegeId],
    );
    res.json(rows.map(toSummary));
  }),
);

// Published innovations from my connections
connectionsRouter.get(
  '/feed',
  ah(async (req, res) => {
    const ids = await connectedIds(req.user!.id);
    if (!ids.length) return res.json([]);
    const rows = await query<Row>(
      `${PROJECT_SELECT} WHERE p.status = 'published' AND p.publisher_id IN (${ids.map(() => '?').join(', ')})
       ORDER BY p.created_at DESC LIMIT 100`,
      ids,
    );
    res.json(rows.map((r) => toProject(r, req.user)));
  }),
);

connectionsRouter.get(
  '/status/:userId',
  ah(async (req, res) => {
    const me = req.user!.id;
    const [row, count] = await Promise.all([
      findPair(me, String(req.params.userId)),
      queryOne<Row>(
        "SELECT COUNT(*) AS n FROM connections WHERE status = 'accepted' AND (user_low = ? OR user_high = ?)",
        [req.params.userId, req.params.userId],
      ),
    ]);
    res.json({ status: statusOf(row, me), connectionCount: Number(count?.n) || 0 });
  }),
);

// Send a request (or accept theirs, if they already sent one)
connectionsRouter.post(
  '/:userId',
  rateLimit({ windowMs: 60 * 60_000, max: 60, message: 'Too many connection requests. Please try again later.' }),
  ah(async (req, res) => {
    const other = await otherInnovator(req);
    if ('error' in other) return res.status(other.status).json({ error: other.error });
    const me = req.user!.id;
    const existing = await findPair(me, other.id);

    if (existing?.status === 'accepted') return res.json({ status: 'connected' });
    if (existing && existing.requester_id === me) return res.json({ status: 'pending_sent' });
    if (existing) {
      await execute("UPDATE connections SET status = 'accepted', accepted_at = UTC_TIMESTAMP(3) WHERE id = ?", [existing.id]);
      await notify(other.id, {
        title: 'Connection accepted',
        message: `${req.user!.name} accepted your connection request.`,
        type: 'connection',
        link: `/profile/${me}`,
      });
      return res.json({ status: 'connected' });
    }

    const [low, high] = pair(me, other.id);
    await execute('INSERT INTO connections (id, user_low, user_high, requester_id) VALUES (?, ?, ?, ?)', [
      newId('conn'),
      low,
      high,
      me,
    ]);
    await notify(other.id, {
      title: 'New connection request',
      message: `${req.user!.name} wants to connect with you.`,
      type: 'connection',
      link: '/circle?tab=requests',
    });
    res.status(201).json({ status: 'pending_sent' });
  }),
);

connectionsRouter.post(
  '/:userId/accept',
  ah(async (req, res) => {
    const other = await otherInnovator(req);
    if ('error' in other) return res.status(other.status).json({ error: other.error });
    const me = req.user!.id;
    const existing = await findPair(me, other.id);
    if (!existing || existing.status !== 'pending' || existing.requester_id !== other.id) {
      return badRequest(res, 'There is no request from this innovator to accept.');
    }
    await execute("UPDATE connections SET status = 'accepted', accepted_at = UTC_TIMESTAMP(3) WHERE id = ?", [existing.id]);
    await notify(other.id, {
      title: 'Connection accepted',
      message: `${req.user!.name} accepted your connection request.`,
      type: 'connection',
      link: `/profile/${me}`,
    });
    res.json({ status: 'connected' });
  }),
);

// Decline a request, cancel mine, or remove a connection
connectionsRouter.delete(
  '/:userId',
  ah(async (req, res) => {
    const [low, high] = pair(req.user!.id, String(req.params.userId));
    await execute('DELETE FROM connections WHERE user_low = ? AND user_high = ?', [low, high]);
    res.json({ status: 'none' });
  }),
);

export { connectedIds };

/** True when the two innovators have an accepted connection */
export async function areConnected(a: string, b: string): Promise<boolean> {
  const row = await findPair(a, b);
  return row?.status === 'accepted';
}
