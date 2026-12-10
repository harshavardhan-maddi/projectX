import { Router } from 'express';
import { query, queryOne, execute, type Row } from '../db.js';
import { toUser, toReport, REPORT_SELECT, toActivityLog, PROJECT_SELECT, toProject } from '../mappers.js';
import { requireAdmin, logActivity, notify } from '../auth.js';
import { ah, badRequest, str } from '../http.js';

// ---- Categories (read: public, write: admin) --------------------------------

export const categoriesRouter = Router();

categoriesRouter.get(
  '/',
  ah(async (_req, res) => {
    const rows = await query<Row>('SELECT name FROM categories ORDER BY sort_order, created_at');
    res.json(rows.map((r) => r.name));
  }),
);

categoriesRouter.post(
  '/',
  requireAdmin,
  ah(async (req, res) => {
    const name = str(req.body?.name, 100);
    if (!name) return badRequest(res, 'Category name is required');
    const max = await queryOne<Row>('SELECT COALESCE(MAX(sort_order), 0) AS m FROM categories');
    await execute('INSERT IGNORE INTO categories (name, sort_order) VALUES (?, ?)', [name, Number(max?.m) + 1]);
    await logActivity(req.user, `Added category: ${name}`, '', req.ip);
    res.status(201).json({ ok: true });
  }),
);

categoriesRouter.delete(
  '/:name',
  requireAdmin,
  ah(async (req, res) => {
    await execute('DELETE FROM categories WHERE name = ?', [req.params.name]);
    await logActivity(req.user, `Removed category: ${req.params.name}`, '', req.ip);
    res.json({ ok: true });
  }),
);

// ---- Admin -------------------------------------------------------------------

export const adminRouter = Router();
adminRouter.use(requireAdmin);

adminRouter.get(
  '/users',
  ah(async (_req, res) => {
    const rows = await query<Row>('SELECT * FROM users ORDER BY created_at DESC');
    res.json(rows.map(toUser));
  }),
);

adminRouter.patch(
  '/users/:id/status',
  ah(async (req, res) => {
    const status = req.body?.status;
    if (status !== 'active' && status !== 'suspended') return badRequest(res, 'Invalid status');
    if (req.params.id === req.user!.id) return badRequest(res, 'You cannot suspend your own account.');
    const target = await queryOne<Row>('SELECT name, role FROM users WHERE id = ?', [req.params.id]);
    if (!target) return res.status(404).json({ error: 'User not found' });
    if (target.role === 'admin') return badRequest(res, 'Administrator accounts cannot be suspended.');
    await execute('UPDATE users SET status = ? WHERE id = ?', [status, req.params.id]);
    await logActivity(req.user, `User status updated to ${status} for ${target.name}`, '', req.ip);
    res.json({ ok: true });
  }),
);

adminRouter.patch(
  '/projects/:id',
  ah(async (req, res) => {
    const row = await queryOne<Row>(`${PROJECT_SELECT} WHERE p.id = ?`, [req.params.id]);
    if (!row) return res.status(404).json({ error: 'Project not found' });

    const sets: string[] = [];
    const params: unknown[] = [];
    if ('featured' in (req.body ?? {})) {
      sets.push('featured = ?');
      params.push(req.body.featured ? 1 : 0);
    }
    if ('status' in (req.body ?? {})) {
      if (!['published', 'draft', 'under_review', 'rejected'].includes(req.body.status)) {
        return badRequest(res, 'Invalid status');
      }
      sets.push('status = ?');
      params.push(req.body.status);
    }
    if (!sets.length) return badRequest(res, 'Nothing to update');
    await execute(`UPDATE projects SET ${sets.join(', ')} WHERE id = ?`, [...params, req.params.id]);

    if ('status' in req.body && req.body.status !== row.status) {
      await notify(row.publisher_id, {
        title: 'Project status updated',
        message: `"${row.title}" is now ${String(req.body.status).replace('_', ' ')}.`,
        type: 'moderation',
        link: `/project/${row.id}`,
      });
    }
    await logActivity(req.user, `Moderated "${row.title}"`, JSON.stringify(req.body), req.ip);
    const updated = await queryOne<Row>(`${PROJECT_SELECT} WHERE p.id = ?`, [req.params.id]);
    res.json(toProject(updated!, req.user));
  }),
);

adminRouter.get(
  '/reports',
  ah(async (_req, res) => {
    const rows = await query<Row>(`${REPORT_SELECT} ORDER BY rp.created_at DESC`);
    res.json(rows.map(toReport));
  }),
);

adminRouter.patch(
  '/reports/:id',
  ah(async (req, res) => {
    const status = req.body?.status;
    if (!['pending', 'reviewed', 'dismissed', 'resolved'].includes(status)) return badRequest(res, 'Invalid status');
    await execute('UPDATE reports SET status = ? WHERE id = ?', [status, req.params.id]);
    await logActivity(req.user, `Report ${req.params.id} marked ${status}`, '', req.ip);
    res.json({ ok: true });
  }),
);

adminRouter.get(
  '/logs',
  ah(async (_req, res) => {
    const rows = await query<Row>('SELECT * FROM activity_logs ORDER BY created_at DESC LIMIT 200');
    res.json(rows.map(toActivityLog));
  }),
);

adminRouter.get(
  '/stats',
  ah(async (_req, res) => {
    const recs = await queryOne<Row>('SELECT COUNT(*) AS n FROM recommendations');
    res.json({ totalRecommendations: Number(recs?.n) || 0 });
  }),
);
