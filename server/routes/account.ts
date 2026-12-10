import { Router } from 'express';
import { query, queryOne, execute, type Row } from '../db.js';
import { toUser, toPublicUser, toNotification, RECOMMENDATION_SELECT, toRecommendation } from '../mappers.js';
import { requireAuth } from '../auth.js';
import { ah } from '../http.js';

/** Signed-in user's own data: likes, saves, received feedback, notifications. */
export const accountRouter = Router();

accountRouter.get(
  '/me/likes',
  requireAuth,
  ah(async (req, res) => {
    const rows = await query<Row>('SELECT project_id FROM likes WHERE user_id = ?', [req.user!.id]);
    res.json(rows.map((r) => r.project_id));
  }),
);

accountRouter.get(
  '/me/saved',
  requireAuth,
  ah(async (req, res) => {
    const rows = await query<Row>('SELECT project_id FROM saved_projects WHERE user_id = ? ORDER BY created_at DESC', [
      req.user!.id,
    ]);
    res.json(rows.map((r) => r.project_id));
  }),
);

// Recommendations received on the user's own projects (admins see all)
accountRouter.get(
  '/me/recommendations',
  requireAuth,
  ah(async (req, res) => {
    const rows =
      req.user!.role === 'admin'
        ? await query<Row>(`${RECOMMENDATION_SELECT} ORDER BY r.created_at DESC`)
        : await query<Row>(`${RECOMMENDATION_SELECT} WHERE p.publisher_id = ? ORDER BY r.created_at DESC`, [
            req.user!.id,
          ]);
    res.json(rows.map(toRecommendation));
  }),
);

accountRouter.patch(
  '/recommendations/:id/read',
  requireAuth,
  ah(async (req, res) => {
    // Only the receiving project owner (or an admin) can mark it read
    const sql =
      req.user!.role === 'admin'
        ? 'UPDATE recommendations SET is_read = 1 WHERE id = ?'
        : `UPDATE recommendations r JOIN projects p ON p.id = r.project_id
           SET r.is_read = 1 WHERE r.id = ? AND p.publisher_id = ?`;
    await execute(sql, req.user!.role === 'admin' ? [req.params.id] : [req.params.id, req.user!.id]);
    res.json({ ok: true });
  }),
);

accountRouter.get(
  '/notifications',
  requireAuth,
  ah(async (req, res) => {
    const rows = await query<Row>(
      'SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 200',
      [req.user!.id],
    );
    res.json(rows.map(toNotification));
  }),
);

accountRouter.patch(
  '/notifications/:id/read',
  requireAuth,
  ah(async (req, res) => {
    await execute('UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?', [req.params.id, req.user!.id]);
    res.json({ ok: true });
  }),
);

accountRouter.post(
  '/notifications/read-all',
  requireAuth,
  ah(async (req, res) => {
    await execute('UPDATE notifications SET is_read = 1 WHERE user_id = ?', [req.user!.id]);
    res.json({ ok: true });
  }),
);

// Public profile. Respects the user's privacy settings unless it's you or an admin.
accountRouter.get(
  '/users/:id',
  ah(async (req, res) => {
    const row = await queryOne<Row>('SELECT * FROM users WHERE id = ?', [req.params.id]);
    if (!row) return res.status(404).json({ error: 'User not found' });
    const full = req.user && (req.user.id === row.id || req.user.role === 'admin');
    res.json(full ? toUser(row) : toPublicUser(row));
  }),
);
