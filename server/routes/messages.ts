import { Router, type Request, type Response, type NextFunction } from 'express';
import { query, queryOne, execute, type Row } from '../db.js';
import { newId, requireAuth, requireStudent, logActivity } from '../auth.js';
import { ah, badRequest, str, rateLimit } from '../http.js';
import { toSummary, connectedIds, areConnected } from './connections.js';
import { pushToUser } from '../push.js';
import type {
  ChatConversation,
  ChatMessage,
  ChatThread,
  LivePulse,
  OversightConversation,
} from '../../src/types/index.js';

const MESSAGE_SELECT = `
  SELECT m.*, p.title AS project_title, p.category AS project_category,
         p.short_description AS project_summary
  FROM messages m LEFT JOIN projects p ON p.id = m.project_id`;

const iso = (d: unknown) => new Date(d as string).toISOString();

const toMessage = (r: Row): ChatMessage => ({
  id: r.id,
  seq: Number(r.seq),
  senderId: r.sender_id,
  recipientId: r.recipient_id,
  body: r.body,
  createdAt: iso(r.created_at),
  readAt: r.read_at ? iso(r.read_at) : undefined,
  project: r.project_id && r.project_title
    ? {
        id: r.project_id,
        title: r.project_title,
        category: r.project_category ?? '',
        shortDescription: r.project_summary ?? '',
      }
    : undefined,
});

const USER_COLS = 'id, name, college, department, avatar_url, role, status, college_id, department_id';

/** Saves a message and returns it. The caller checks the two are connected. */
export async function insertMessage(
  senderId: string,
  recipientId: string,
  body: string,
  projectId: string | null = null,
): Promise<ChatMessage> {
  const id = newId('msg');
  await execute('INSERT INTO messages (id, sender_id, recipient_id, body, project_id) VALUES (?, ?, ?, ?, ?)', [
    id,
    senderId,
    recipientId,
    body,
    projectId,
  ]);
  const row = await queryOne<Row>(`${MESSAGE_SELECT} WHERE m.id = ?`, [id]);
  void pushMessage(senderId, recipientId, body, row?.project_title as string | undefined);
  return toMessage(row!);
}

/** The new message on the recipient's devices; one notification per chat, updated as messages arrive */
async function pushMessage(senderId: string, recipientId: string, body: string, projectTitle?: string) {
  const sender = await queryOne<Row>('SELECT name FROM users WHERE id = ?', [senderId]).catch(() => undefined);
  const text = body || (projectTitle ? `💡 Sent you an innovation: ${projectTitle}` : 'Sent you an innovation');
  await pushToUser(recipientId, {
    title: (sender?.name as string) || 'New message',
    body: body && projectTitle ? `💡 ${projectTitle}: ${body}` : text,
    url: `/chat/${senderId}`,
    tag: `chat-${senderId}`,
  });
}

/** Messages between two people: the latest 200, or those after `after` */
async function threadMessages(a: string, b: string, after: number | null): Promise<ChatMessage[]> {
  const pair = '((m.sender_id = ? AND m.recipient_id = ?) OR (m.sender_id = ? AND m.recipient_id = ?))';
  if (after !== null) {
    const rows = await query<Row>(`${MESSAGE_SELECT} WHERE ${pair} AND m.seq > ? ORDER BY m.seq ASC LIMIT 500`, [
      a, b, b, a, after,
    ]);
    return rows.map(toMessage);
  }
  const rows = await query<Row>(`${MESSAGE_SELECT} WHERE ${pair} ORDER BY m.seq DESC LIMIT 200`, [a, b, b, a]);
  return rows.reverse().map(toMessage);
}

/**
 * Goes up when messages of a person's chats are deleted, so their open chat reloads.
 * Kept in memory: after a restart it starts again at 0, which just causes one reload.
 */
const chatVersions = new Map<string, number>();
const bumpChats = (...userIds: string[]) => {
  for (const id of userIds) chatVersions.set(id, (chatVersions.get(id) ?? 0) + 1);
};

const afterParam = (v: unknown): number | null => {
  const n = Number(v);
  return v !== undefined && v !== '' && Number.isInteger(n) && n >= 0 ? n : null;
};

// ---- Innovators' chat -----------------------------------------------------------

export const messagesRouter = Router();
messagesRouter.use(requireStudent);

// Conversations: everyone I've messaged with, plus connections I haven't messaged yet
messagesRouter.get(
  '/',
  ah(async (req, res) => {
    const me = req.user!.id;
    const [stats, connected] = await Promise.all([
      query<Row>(
        `SELECT other, MAX(seq) AS last_seq, SUM(recipient_id = ? AND read_at IS NULL) AS unread
         FROM (SELECT IF(sender_id = ?, recipient_id, sender_id) AS other, seq, recipient_id, read_at
               FROM messages WHERE sender_id = ? OR recipient_id = ?) t
         GROUP BY other`,
        [me, me, me, me],
      ),
      connectedIds(me),
    ]);

    const ids = [...new Set([...stats.map((s) => s.other as string), ...connected])];
    if (!ids.length) return res.json([]);

    const lastSeqs = stats.map((s) => Number(s.last_seq));
    const [users, lasts] = await Promise.all([
      query<Row>(`SELECT ${USER_COLS} FROM users WHERE id IN (?) AND role = 'student' AND status = 'active'`, [ids]),
      lastSeqs.length ? query<Row>(`${MESSAGE_SELECT} WHERE m.seq IN (?)`, [lastSeqs]) : Promise.resolve([] as Row[]),
    ]);
    const lastBySeq = new Map(lasts.map((r) => [Number(r.seq), r]));
    const statBy = new Map(stats.map((s) => [s.other as string, s]));
    const connectedSet = new Set(connected);

    const list: ChatConversation[] = users.map((u) => {
      const st = statBy.get(u.id);
      const last = st ? lastBySeq.get(Number(st.last_seq)) : undefined;
      return {
        user: toSummary(u),
        connected: connectedSet.has(u.id),
        unread: Number(st?.unread) || 0,
        lastMessage: last && {
          body: last.body,
          projectTitle: last.project_title ?? undefined,
          fromMe: last.sender_id === me,
          createdAt: iso(last.created_at),
          seq: Number(last.seq),
        },
      };
    });
    list.sort(
      (x, y) => (y.lastMessage?.seq ?? 0) - (x.lastMessage?.seq ?? 0) || x.user.name.localeCompare(y.user.name),
    );
    res.json(list);
  }),
);

// One conversation (marks their messages to me as read). ?after=<seq> returns only newer ones.
messagesRouter.get(
  '/:userId',
  ah(async (req, res) => {
    const me = req.user!.id;
    const other = await queryOne<Row>(`SELECT ${USER_COLS} FROM users WHERE id = ? AND role = 'student'`, [
      req.params.userId,
    ]);
    if (!other || other.id === me) return res.status(404).json({ error: 'Innovator not found.' });

    const [messages, connected] = await Promise.all([
      threadMessages(me, other.id, afterParam(req.query.after)),
      areConnected(me, other.id),
    ]);
    if (messages.some((m) => m.recipientId === me && !m.readAt)) {
      await execute(
        'UPDATE messages SET read_at = UTC_TIMESTAMP(3) WHERE sender_id = ? AND recipient_id = ? AND read_at IS NULL',
        [other.id, me],
      );
    }
    const thread: ChatThread = { user: toSummary(other), connected, messages };
    res.json(thread);
  }),
);

// Delete one of my own messages: it is erased for both of us (and from the staff view)
messagesRouter.delete(
  '/:userId/messages/:messageId',
  ah(async (req, res) => {
    const me = req.user!.id;
    const otherId = String(req.params.userId);
    const r = await execute('DELETE FROM messages WHERE id = ? AND sender_id = ? AND recipient_id = ?', [
      req.params.messageId,
      me,
      otherId,
    ]);
    if (!r.affectedRows) return res.status(404).json({ error: 'Message not found. You can only delete messages you sent.' });
    bumpChats(me, otherId);
    res.json({ ok: true });
  }),
);

// Delete the whole chat with someone: every message between us is erased, for both of us
messagesRouter.delete(
  '/:userId',
  ah(async (req, res) => {
    const me = req.user!.id;
    const otherId = String(req.params.userId);
    if (otherId === me) return badRequest(res, 'That is not a chat.');
    const r = await execute(
      'DELETE FROM messages WHERE (sender_id = ? AND recipient_id = ?) OR (sender_id = ? AND recipient_id = ?)',
      [me, otherId, otherId, me],
    );
    bumpChats(me, otherId);
    if (r.affectedRows) await logActivity(req.user, 'Deleted a chat', `${r.affectedRows} message(s)`, req.ip);
    res.json({ deleted: r.affectedRows });
  }),
);

messagesRouter.post(
  '/:userId',
  rateLimit({ windowMs: 60_000, max: 40, message: 'You are sending messages too fast. Please wait a moment.' }),
  ah(async (req, res) => {
    const me = req.user!.id;
    const otherId = String(req.params.userId);
    if (otherId === me) return badRequest(res, 'You cannot message yourself.');
    if (!(await areConnected(me, otherId))) {
      return res.status(403).json({ error: 'You can only message innovators you are connected with.' });
    }
    const body = str(req.body?.body, 2_000);
    if (!body) return badRequest(res, 'Please write a message.');
    res.status(201).json(await insertMessage(me, otherId, body));
  }),
);

// ---- Live pulse -------------------------------------------------------------------
// Polled every few seconds by every signed-in page. Small and cheap: the page compares
// the values and only fetches the full data that changed.

export const liveRouter = Router();

liveRouter.get(
  '/',
  requireAuth,
  ah(async (req, res) => {
    const me = req.user!.id;
    const n = await queryOne<Row>(
      'SELECT COUNT(*) AS total, COALESCE(SUM(is_read = 0), 0) AS unread, MAX(created_at) AS last FROM notifications WHERE user_id = ?',
      [me],
    );
    const pulse: LivePulse = {
      notifications: {
        unread: Number(n?.unread) || 0,
        sig: `${n?.total ?? 0}:${n?.unread ?? 0}:${n?.last ? iso(n.last) : ''}`,
      },
    };

    if (req.user!.role === 'student') {
      const [m, c] = await Promise.all([
        queryOne<Row>(
          `SELECT COALESCE(SUM(recipient_id = ? AND read_at IS NULL), 0) AS unread, COALESCE(MAX(seq), 0) AS last_seq
           FROM messages WHERE sender_id = ? OR recipient_id = ?`,
          [me, me, me],
        ),
        queryOne<Row>(
          `SELECT COUNT(*) AS total,
                  COALESCE(SUM(status = 'pending' AND requester_id <> ?), 0) AS incoming,
                  COALESCE(SUM(status = 'accepted'), 0) AS accepted,
                  MAX(created_at) AS last_created, MAX(accepted_at) AS last_accepted
           FROM connections WHERE user_low = ? OR user_high = ?`,
          [me, me, me],
        ),
      ]);
      pulse.messages = { unread: Number(m?.unread) || 0, lastSeq: Number(m?.last_seq) || 0, version: chatVersions.get(me) ?? 0 };
      pulse.connections = {
        pendingIncoming: Number(c?.incoming) || 0,
        sig: [c?.total, c?.incoming, c?.accepted, c?.last_created && iso(c.last_created), c?.last_accepted && iso(c.last_accepted)].join(':'),
      };
    }
    res.json(pulse);
  }),
);

// ---- Oversight: college, department and admin logins read chats (never write) ------

function requireOverseer(req: Request, res: Response, next: NextFunction) {
  if (!req.user) return res.status(401).json({ error: 'Please sign in to continue.' });
  if (!['admin', 'college', 'department'].includes(req.user.role)) {
    return res.status(403).json({ error: 'Only college, department and admin logins can view chats.' });
  }
  next();
}

/** SQL limiting chats to the login's college or department (admin: everything) */
function scopeOf(req: Request): { sql: string; params: unknown[] } | { error: string } {
  const u = req.user!;
  if (u.role === 'admin') return { sql: '1 = 1', params: [] };
  const col = u.role === 'college' ? 'college_id' : 'department_id';
  const id = u.role === 'college' ? u.collegeId : u.departmentId;
  if (!id) return { error: 'This login is not linked to a college or department.' };
  return { sql: `(ua.${col} = ? OR ub.${col} = ?)`, params: [id, id] };
}

export const oversightRouter = Router();
oversightRouter.use(requireOverseer);

oversightRouter.get(
  '/',
  ah(async (req, res) => {
    const scope = scopeOf(req);
    if ('error' in scope) return res.status(409).json({ error: scope.error });
    const rows = await query<Row>(
      `SELECT t.a_id, t.b_id, t.n, t.last_seq,
              ua.id AS a_uid, ua.name AS a_name, ua.college AS a_college, ua.department AS a_department,
              ua.avatar_url AS a_avatar, ua.role AS a_role,
              ub.id AS b_uid, ub.name AS b_name, ub.college AS b_college, ub.department AS b_department,
              ub.avatar_url AS b_avatar, ub.role AS b_role,
              lm.body AS last_body, lm.created_at AS last_at, lm.project_id AS last_project
       FROM (SELECT LEAST(sender_id, recipient_id) AS a_id, GREATEST(sender_id, recipient_id) AS b_id,
                    COUNT(*) AS n, MAX(seq) AS last_seq
             FROM messages GROUP BY a_id, b_id) t
       JOIN users ua ON ua.id = t.a_id
       JOIN users ub ON ub.id = t.b_id
       JOIN messages lm ON lm.seq = t.last_seq
       WHERE ${scope.sql}
       ORDER BY t.last_seq DESC
       LIMIT 300`,
      scope.params,
    );
    const pick = (r: Row, p: 'a' | 'b') =>
      toSummary({
        id: r[`${p}_uid`],
        name: r[`${p}_name`],
        college: r[`${p}_college`],
        department: r[`${p}_department`],
        avatar_url: r[`${p}_avatar`],
        role: r[`${p}_role`],
      } as Row);
    const list: OversightConversation[] = rows.map((r) => ({
      a: pick(r, 'a'),
      b: pick(r, 'b'),
      messageCount: Number(r.n),
      lastAt: iso(r.last_at),
      lastBody: r.last_body || (r.last_project ? 'Sent an innovation' : ''),
    }));
    res.json(list);
  }),
);

oversightRouter.get(
  '/:a/:b',
  ah(async (req, res) => {
    const scope = scopeOf(req);
    if ('error' in scope) return res.status(409).json({ error: scope.error });
    const pair = await queryOne<Row>(
      `SELECT ua.id AS a_id, ub.id AS b_id FROM users ua JOIN users ub ON ub.id = ?
       WHERE ua.id = ? AND ${scope.sql}`,
      [req.params.b, req.params.a, ...scope.params],
    );
    if (!pair) return res.status(404).json({ error: 'Chat not found.' });
    const after = afterParam(req.query.after);
    const messages = await threadMessages(pair.a_id, pair.b_id, after);
    // Record who opened which chat (not on the automatic refreshes)
    if (after === null) {
      const names = await query<Row>('SELECT name FROM users WHERE id IN (?)', [[pair.a_id, pair.b_id]]);
      await logActivity(req.user, 'Viewed a chat', names.map((n) => n.name).join(' ↔ '), req.ip);
    }
    res.json({ messages });
  }),
);
