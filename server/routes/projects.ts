import { Router, type Request } from 'express';
import { query, queryOne, execute, transaction, toJson, type Row } from '../db.js';
import { PROJECT_SELECT, toProject, RECOMMENDATION_SELECT, toRecommendation, avatarFor } from '../mappers.js';
import { connectedIds } from './connections.js';
import type { ProjectComment } from '../../src/types/index.js';
import { newId, requireAuth, requireStudent, logActivity, notify } from '../auth.js';
import { ah, badRequest, str, optStr, strList, rateLimit } from '../http.js';

export const projectsRouter = Router();

const STATUSES = ['published', 'draft', 'under_review', 'rejected'] as const;
const REC_CATEGORIES = ['Improvement', 'Collaboration', 'Appreciation', 'Bug / Issue', 'Other'];

async function loadProject(id: string, req: Request) {
  const row = await queryOne<Row>(`${PROJECT_SELECT} WHERE p.id = ?`, [id]);
  return row ? { row, project: toProject(row, req.user) } : undefined;
}

/** College / department logins may also open their own innovators' non-draft projects. */
const inInstitutionScope = (row: Row, req: Request) =>
  row.status !== 'draft' &&
  ((req.user?.role === 'college' && !!req.user.collegeId && req.user.collegeId === row.publisher_college_id) ||
    (req.user?.role === 'department' &&
      !!req.user.departmentId &&
      req.user.departmentId === row.publisher_department_id));

const canView = (row: Row, req: Request) =>
  row.status === 'published' ||
  req.user?.role === 'admin' ||
  req.user?.id === row.publisher_id ||
  inInstitutionScope(row, req);

const canEdit = (row: Row, req: Request) => req.user?.role === 'admin' || req.user?.id === row.publisher_id;

/**
 * An innovation has exactly these fields: title, category, description, problem
 * statement, solution, GitHub URL, deployed URL, tools and technologies. Anything
 * else in the request is ignored. partial: only the fields present (editing).
 * Returns the DB columns, or an error message.
 */
async function projectColumns(
  b: any,
  { partial }: { partial: boolean },
): Promise<{ cols: Record<string, unknown> } | { error: string }> {
  const cols: Record<string, unknown> = {};
  const has = (k: string) => !partial || k in b;

  const required: [string, string, number, string][] = [
    ['title', 'title', 255, 'Please enter a title.'],
    ['problemStatement', 'problem_statement', 20_000, 'Please describe the problem statement.'],
    ['proposedSolution', 'proposed_solution', 20_000, 'Please describe your solution.'],
  ];
  for (const [key, col, max, message] of required) {
    if (!has(key)) continue;
    const value = str(b[key], max);
    if (!value) return { error: message };
    cols[col] = value;
  }

  if (has('description')) {
    const description = str(b.description, 20_000);
    if (!description) return { error: 'Please enter a description.' };
    cols.short_description = description;
    cols.detailed_description = description;
  }

  if (has('category')) {
    const category = str(b.category, 100);
    if (!category || !(await queryOne('SELECT name FROM categories WHERE name = ?', [category]))) {
      return { error: 'Please choose a category from the list.' };
    }
    cols.category = category;
  }

  for (const [key, col, label] of [
    ['githubUrl', 'github_url', 'GitHub URL'],
    ['liveUrl', 'live_url', 'Deployed URL'],
  ] as const) {
    if (!has(key)) continue;
    const url = optStr(b[key], 2_000);
    // Links are shown to everyone: only real web addresses (no javascript: etc.)
    if (url && !/^https?:\/\/[^\s]+$/i.test(url)) return { error: `${label} must start with http:// or https://` };
    cols[col] = url ?? null;
  }

  if (has('tools')) cols.tools = toJson(strList(b.tools, 50).map((t) => t.slice(0, 100)));
  if (has('technologies')) cols.technologies = toJson(strList(b.technologies, 50).map((t) => t.slice(0, 100)));

  return { cols };
}

// ---- Read --------------------------------------------------------------------

type ProjectOut = ReturnType<typeof toProject>;

/**
 * What signed-out visitors get: only what a project card shows (and what the browse
 * filters need). The full write-up, links, screenshots and team contact details
 * are only sent to signed-in users.
 */
const toCardPreview = (p: ProjectOut): ProjectOut => ({
  id: p.id,
  title: p.title,
  shortDescription: p.shortDescription,
  category: p.category,
  technologies: p.technologies,
  isTeamProject: p.isTeamProject,
  teamMembers: p.teamMembers?.map((m) => ({ name: m.name, rollNumber: '', department: '', isLeader: m.isLeader })),
  publisherId: p.publisherId,
  publisherName: p.publisherName,
  publisherCollege: p.publisherCollege,
  publisherDepartment: p.publisherDepartment,
  publisherAvatar: p.publisherAvatar,
  status: p.status,
  featured: p.featured,
  likesCount: p.likesCount,
  commentsCount: p.commentsCount,
  createdAt: p.createdAt,
  detailedDescription: '',
  problemStatement: '',
  proposedSolution: '',
  features: [],
  realWorldUseCases: [],
  targetAudience: '',
  howItWorks: '',
  screenshots: [],
});

// Everyone sees published projects; owners also see their own drafts; admins see all.
projectsRouter.get(
  '/',
  ah(async (req, res) => {
    let rows: Row[];
    if (req.user?.role === 'admin') {
      rows = await query<Row>(`${PROJECT_SELECT} ORDER BY p.created_at DESC`);
    } else if (req.user?.role === 'college' || req.user?.role === 'department') {
      // Published projects, plus their own institution's projects under review
      const col = req.user.role === 'college' ? 'college_id' : 'department_id';
      rows = await query<Row>(
        `${PROJECT_SELECT} WHERE p.status = 'published' OR (p.status <> 'draft' AND u.${col} = ?)
         ORDER BY p.created_at DESC`,
        [req.user.role === 'college' ? req.user.collegeId : req.user.departmentId],
      );
    } else if (req.user) {
      rows = await query<Row>(
        `${PROJECT_SELECT} WHERE p.status = 'published' OR p.publisher_id = ? ORDER BY p.created_at DESC`,
        [req.user.id],
      );
    } else {
      rows = await query<Row>(`${PROJECT_SELECT} WHERE p.status = 'published' ORDER BY p.created_at DESC`);
      return res.json(rows.map((r) => toCardPreview(toProject(r))));
    }
    res.json(rows.map((r) => toProject(r, req.user)));
  }),
);

// Opening a project needs an account
projectsRouter.get(
  '/:id',
  requireAuth,
  ah(async (req, res) => {
    const found = await loadProject(req.params.id, req);
    if (!found || !canView(found.row, req)) return res.status(404).json({ error: 'Project not found' });
    res.json(found.project);
  }),
);

projectsRouter.post(
  '/:id/view',
  ah(async (req, res) => {
    await execute("UPDATE projects SET views_count = views_count + 1 WHERE id = ? AND status = 'published'", [
      req.params.id,
    ]);
    res.json({ ok: true });
  }),
);

// ---- Write -------------------------------------------------------------------

// Only innovators publish
projectsRouter.post(
  '/',
  requireStudent,
  ah(async (req, res) => {
    const result = await projectColumns(req.body ?? {}, { partial: false });
    if ('error' in result) return badRequest(res, result.error);
    // Columns from the earlier, longer form that the table still requires
    const cols: Record<string, unknown> = {
      ...result.cols,
      features: '[]',
      real_world_use_cases: '[]',
      target_audience: '',
      how_it_works: '',
      screenshots: '[]',
      is_team_project: 0,
    };

    const status = req.body.status === 'draft' ? 'draft' : 'published';
    const id = newId('proj');
    const names = Object.keys(cols);
    await execute(
      `INSERT INTO projects (id, publisher_id, status, views_count, ${names.join(', ')})
       VALUES (?, ?, ?, 0, ${names.map(() => '?').join(', ')})`,
      [id, req.user!.id, status, ...Object.values(cols)],
    );
    await logActivity(req.user, `Published new innovation: "${cols.title}"`, '', req.ip);
    res.status(201).json((await loadProject(id, req))!.project);
  }),
);

projectsRouter.put(
  '/:id',
  requireAuth,
  ah(async (req, res) => {
    const found = await loadProject(req.params.id, req);
    if (!found) return res.status(404).json({ error: 'Project not found' });
    if (!canEdit(found.row, req)) return res.status(403).json({ error: 'You can only edit your own projects.' });

    const result = await projectColumns(req.body ?? {}, { partial: true });
    if ('error' in result) return badRequest(res, result.error);
    const cols = result.cols;
    // Owners may switch between draft and published; other statuses are admin-only
    if ('status' in (req.body ?? {})) {
      const s = req.body.status;
      const allowed = req.user!.role === 'admin' ? STATUSES : (['published', 'draft'] as const);
      if (!(allowed as readonly string[]).includes(s)) return badRequest(res, 'Invalid status.');
      cols.status = s;
    }
    const names = Object.keys(cols);
    if (names.length) {
      await execute(`UPDATE projects SET ${names.map((n) => `${n} = ?`).join(', ')} WHERE id = ?`, [
        ...Object.values(cols),
        req.params.id,
      ]);
    }
    await logActivity(req.user, `Updated project: "${found.project.title}"`, '', req.ip);
    res.json((await loadProject(req.params.id, req))!.project);
  }),
);

projectsRouter.delete(
  '/:id',
  requireAuth,
  ah(async (req, res) => {
    const found = await loadProject(req.params.id, req);
    if (!found) return res.status(404).json({ error: 'Project not found' });
    if (!canEdit(found.row, req)) {
      return res.status(403).json({ error: 'Unauthorized: You can only delete your own projects.' });
    }
    await execute('DELETE FROM projects WHERE id = ?', [req.params.id]);
    await logActivity(req.user, `Deleted project: "${found.project.title}"`, '', req.ip);
    res.json({ ok: true });
  }),
);

// ---- Likes & saves -----------------------------------------------------------

projectsRouter.post(
  '/:id/like',
  requireStudent,
  ah(async (req, res) => {
    const found = await loadProject(req.params.id, req);
    if (!found || !canView(found.row, req)) return res.status(404).json({ error: 'Project not found' });
    if (found.row.publisher_id === req.user!.id) {
      return badRequest(res, 'You cannot like your own project');
    }

    const liked = await transaction(async (conn) => {
      const [del] = await conn.execute('DELETE FROM likes WHERE project_id = ? AND user_id = ?', [
        req.params.id,
        req.user!.id,
      ]);
      if ((del as any).affectedRows > 0) return false;
      await conn.execute('INSERT INTO likes (id, project_id, user_id) VALUES (?, ?, ?)', [
        newId('like'),
        req.params.id,
        req.user!.id,
      ]);
      return true;
    });

    if (liked) {
      await notify(found.row.publisher_id, {
        title: 'New Like on your Innovation',
        message: `${req.user!.name} appreciated "${found.project.title}".`,
        type: 'like',
        link: `/project/${req.params.id}`,
      });
    }
    const count = await queryOne<Row>('SELECT COUNT(*) AS n FROM likes WHERE project_id = ?', [req.params.id]);
    res.json({ liked, totalLikes: Number(count?.n) || 0 });
  }),
);

projectsRouter.post(
  '/:id/save',
  requireStudent,
  ah(async (req, res) => {
    const found = await loadProject(req.params.id, req);
    if (!found || !canView(found.row, req)) return res.status(404).json({ error: 'Project not found' });
    const del = await execute('DELETE FROM saved_projects WHERE user_id = ? AND project_id = ?', [
      req.user!.id,
      req.params.id,
    ]);
    if (del.affectedRows > 0) return res.json({ saved: false });
    await execute('INSERT INTO saved_projects (id, user_id, project_id) VALUES (?, ?, ?)', [
      newId('save'),
      req.user!.id,
      req.params.id,
    ]);
    res.json({ saved: true });
  }),
);

// ---- Comments ----------------------------------------------------------------
// Anyone signed in who can see a published innovation can comment on it. A comment
// can be deleted by its author, the innovation's owner or an admin.

function toComment(r: Row, req: Request, projectOwnerId: string): ProjectComment {
  return {
    id: r.id,
    projectId: r.project_id,
    body: r.body,
    createdAt: new Date(r.created_at).toISOString(),
    author: {
      id: r.user_id,
      name: r.author_name,
      college: r.author_college ?? '',
      department: r.author_department ?? '',
      avatarUrl: avatarFor(r.author_role, r.author_avatar, r.user_id),
      role: r.author_role,
    },
    canDelete: req.user!.id === r.user_id || req.user!.id === projectOwnerId || req.user!.role === 'admin',
  };
}

const COMMENT_SELECT = `
  SELECT c.*, u.name AS author_name, u.college AS author_college, u.department AS author_department,
         u.avatar_url AS author_avatar, u.role AS author_role
  FROM comments c JOIN users u ON u.id = c.user_id`;

projectsRouter.get(
  '/:id/comments',
  requireAuth,
  ah(async (req, res) => {
    const found = await loadProject(req.params.id, req);
    if (!found || !canView(found.row, req)) return res.status(404).json({ error: 'Project not found' });
    const rows = await query<Row>(`${COMMENT_SELECT} WHERE c.project_id = ? ORDER BY c.created_at ASC LIMIT 500`, [
      req.params.id,
    ]);
    res.json(rows.map((r) => toComment(r, req, found.row.publisher_id)));
  }),
);

projectsRouter.post(
  '/:id/comments',
  requireAuth,
  rateLimit({ windowMs: 60_000, max: 10, message: 'You are commenting too fast. Please wait a moment.' }),
  ah(async (req, res) => {
    const found = await loadProject(req.params.id, req);
    if (!found || !canView(found.row, req)) return res.status(404).json({ error: 'Project not found' });
    if (found.row.status !== 'published') return badRequest(res, 'Comments open once the innovation is published.');
    const body = str(req.body?.body, 2_000);
    if (!body) return badRequest(res, 'Please write a comment.');

    const id = newId('cmt');
    await execute('INSERT INTO comments (id, project_id, user_id, body) VALUES (?, ?, ?, ?)', [
      id,
      req.params.id,
      req.user!.id,
      body,
    ]);
    if (found.row.publisher_id !== req.user!.id) {
      await notify(found.row.publisher_id, {
        title: 'New comment on your innovation',
        message: `${req.user!.name} commented on "${found.project.title}": ${body.length > 80 ? `${body.slice(0, 80)}…` : body}`,
        type: 'comment',
        link: `/project/${req.params.id}#comments`,
      });
    }
    const row = await queryOne<Row>(`${COMMENT_SELECT} WHERE c.id = ?`, [id]);
    res.status(201).json(toComment(row!, req, found.row.publisher_id));
  }),
);

projectsRouter.delete(
  '/:id/comments/:commentId',
  requireAuth,
  ah(async (req, res) => {
    const row = await queryOne<Row>(
      'SELECT c.id, c.user_id, p.publisher_id FROM comments c JOIN projects p ON p.id = c.project_id WHERE c.id = ? AND c.project_id = ?',
      [req.params.commentId, req.params.id],
    );
    if (!row) return res.status(404).json({ error: 'Comment not found.' });
    const allowed = req.user!.id === row.user_id || req.user!.id === row.publisher_id || req.user!.role === 'admin';
    if (!allowed) return res.status(403).json({ error: 'You can only delete your own comments.' });
    await execute('DELETE FROM comments WHERE id = ?', [row.id]);
    res.json({ ok: true });
  }),
);

// ---- Share with my circle ------------------------------------------------------
// An innovator sends a published innovation to all their connections (as a notification).

projectsRouter.post(
  '/:id/share-circle',
  requireStudent,
  rateLimit({ windowMs: 60 * 60_000, max: 20, message: 'You have shared a lot recently. Please try again later.' }),
  ah(async (req, res) => {
    const found = await loadProject(req.params.id, req);
    if (!found || !canView(found.row, req)) return res.status(404).json({ error: 'Project not found' });
    if (found.row.status !== 'published') return badRequest(res, 'Only published innovations can be shared.');
    const ids = await connectedIds(req.user!.id);
    if (!ids.length) return badRequest(res, 'You have no connections yet. Connect with innovators to build your circle.');
    const mine = found.row.publisher_id === req.user!.id;
    for (const id of ids) {
      await notify(id, {
        title: mine ? 'New innovation in your circle' : 'Shared with your circle',
        message: mine
          ? `${req.user!.name} shared their innovation "${found.project.title}" with you.`
          : `${req.user!.name} shared "${found.project.title}" by ${found.project.publisherName} with you.`,
        type: 'share',
        link: `/project/${req.params.id}`,
      });
    }
    await logActivity(req.user, `Shared "${found.project.title}" with their circle`, `${ids.length} connection(s)`, req.ip);
    res.json({ sharedWith: ids.length });
  }),
);

// ---- Private recommendations & reports --------------------------------------

projectsRouter.post(
  '/:id/recommendations',
  requireStudent,
  ah(async (req, res) => {
    const found = await loadProject(req.params.id, req);
    if (!found || !canView(found.row, req)) return res.status(404).json({ error: 'Target project not found' });
    const subject = str(req.body?.subject, 255);
    const content = str(req.body?.content, 10_000);
    const category = REC_CATEGORIES.includes(req.body?.category) ? req.body.category : 'Other';
    if (!subject || !content) return badRequest(res, 'Please enter a subject and your recommendation content.');

    const id = newId('rec');
    await execute(
      'INSERT INTO recommendations (id, project_id, sender_id, subject, content, category) VALUES (?, ?, ?, ?, ?, ?)',
      [id, req.params.id, req.user!.id, subject, content, category],
    );
    await notify(found.row.publisher_id, {
      title: 'New Private Recommendation',
      message: `${req.user!.name} submitted a private recommendation for "${found.project.title}".`,
      type: 'recommendation',
      link: '/dashboard?tab=recommendations',
    });
    await logActivity(req.user, `Sent private recommendation for "${found.project.title}"`, '', req.ip);
    const row = await queryOne<Row>(`${RECOMMENDATION_SELECT} WHERE r.id = ?`, [id]);
    res.status(201).json(toRecommendation(row!));
  }),
);

projectsRouter.post(
  '/:id/reports',
  requireStudent,
  ah(async (req, res) => {
    const found = await loadProject(req.params.id, req);
    if (!found || !canView(found.row, req)) return res.status(404).json({ error: 'Project not found' });
    const reason = str(req.body?.reason, 255);
    const details = str(req.body?.details, 5_000);
    if (!reason || !details) return badRequest(res, 'Please provide details explaining your report.');

    const id = newId('rep');
    await execute('INSERT INTO reports (id, project_id, reporter_id, reason, details) VALUES (?, ?, ?, ?, ?)', [
      id,
      req.params.id,
      req.user!.id,
      reason,
      details,
    ]);
    await logActivity(req.user, `Reported project: ${found.project.title}`, reason, req.ip);
    res.status(201).json({
      id,
      projectId: req.params.id,
      projectTitle: found.project.title,
      reporterId: req.user!.id,
      reporterName: req.user!.name,
      reason,
      details,
      status: 'pending',
      createdAt: new Date().toISOString(),
    });
  }),
);
