import { Router } from 'express';
import { and, asc, count, desc, eq } from 'drizzle-orm';
import { db } from '../db/index.ts';
import {
  activityLogs,
  adminUsers,
  notifications,
  projectCategories,
  projectLikes,
  projectRecommendations,
  projectReports,
  projects,
  supportRequests,
  userProfiles,
  users,
} from '../db/schema.ts';
import { AuthRequest, requireAdmin, requireAuth } from '../middleware/auth.ts';
import { sanitizeText, slugify } from '../utils/validation.ts';

const router = Router();

router.use(requireAuth, requireAdmin);

router.get('/overview', async (_req, res) => {
  try {
    const [
      totalUsersRow,
      activeUsersRow,
      suspendedUsersRow,
      totalProjectsRow,
      publishedProjectsRow,
      draftProjectsRow,
      totalLikesRow,
      totalRecsRow,
      pendingReportsRow,
      openSupportRow,
    ] = await Promise.all([
      db.select({ value: count() }).from(users),
      db.select({ value: count() }).from(users).where(eq(users.status, 'active')),
      db.select({ value: count() }).from(users).where(eq(users.status, 'suspended')),
      db.select({ value: count() }).from(projects),
      db.select({ value: count() }).from(projects).where(eq(projects.status, 'published')),
      db.select({ value: count() }).from(projects).where(eq(projects.status, 'draft')),
      db.select({ value: count() }).from(projectLikes),
      db.select({ value: count() }).from(projectRecommendations),
      db.select({ value: count() }).from(projectReports).where(eq(projectReports.status, 'pending')),
      db.select({ value: count() }).from(supportRequests).where(eq(supportRequests.status, 'open')),
    ]);

    return res.json({
      stats: {
        totalUsers: totalUsersRow[0]?.value || 0,
        activeUsers: activeUsersRow[0]?.value || 0,
        suspendedUsers: suspendedUsersRow[0]?.value || 0,
        totalProjects: totalProjectsRow[0]?.value || 0,
        publishedProjects: publishedProjectsRow[0]?.value || 0,
        draftProjects: draftProjectsRow[0]?.value || 0,
        totalLikes: totalLikesRow[0]?.value || 0,
        totalRecommendations: totalRecsRow[0]?.value || 0,
        pendingReports: pendingReportsRow[0]?.value || 0,
        openSupportRequests: openSupportRow[0]?.value || 0,
      },
    });
  } catch (error) {
    console.error('Admin overview error:', error);
    return res.status(500).json({ error: 'Unable to load platform overview.' });
  }
});

router.get('/users', async (req, res) => {
  try {
    const search = sanitizeText(String(req.query.search || ''), 120).toLowerCase();
    const college = sanitizeText(String(req.query.college || ''), 160).toLowerCase();
    const department = sanitizeText(String(req.query.department || ''), 160).toLowerCase();
    const page = Math.max(1, parseInt(String(req.query.page || '1'), 10) || 1);
    const limit = 20;

    // Never select passwordHash, verificationToken, or resetToken!
    const rows = await db
      .select({
        id: users.id,
        email: users.email,
        role: users.role,
        status: users.status,
        emailVerified: users.emailVerified,
        authProvider: users.authProvider,
        createdAt: users.createdAt,
        lastLoginAt: users.lastLoginAt,
        fullName: userProfiles.fullName,
        collegeName: userProfiles.collegeName,
        rollNumber: userProfiles.rollNumber,
        department: userProfiles.department,
        permissionLevel: adminUsers.permissionLevel,
      })
      .from(users)
      .leftJoin(userProfiles, eq(users.id, userProfiles.userId))
      .leftJoin(adminUsers, eq(users.id, adminUsers.userId))
      .orderBy(desc(users.createdAt));

    const filtered = rows.filter((u) => {
      if (college && (u.collegeName || '').toLowerCase() !== college) return false;
      if (department && (u.department || '').toLowerCase() !== department) return false;
      if (search) {
        const hay = [u.fullName, u.email, u.collegeName, u.rollNumber, u.department]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(search)) return false;
      }
      return true;
    });

    const total = filtered.length;
    const paginated = filtered.slice((page - 1) * limit, page * limit);
    return res.json({
      users: paginated,
      pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
    });
  } catch (error) {
    console.error('Admin list users error:', error);
    return res.status(500).json({ error: 'Unable to list users.' });
  }
});

router.patch('/users/:id/status', async (req: AuthRequest, res) => {
  try {
    const targetId = parseInt(String(req.params.id), 10);
    const nextStatus = req.body.status === 'suspended' ? 'suspended' : 'active';
    if (!Number.isFinite(targetId)) {
      return res.status(400).json({ error: 'Invalid user ID.' });
    }
    if (targetId === req.currentUser!.id && nextStatus === 'suspended') {
      return res.status(400).json({ error: 'You cannot suspend your own admin account.' });
    }

    await db
      .update(users)
      .set({ status: nextStatus, updatedAt: new Date() })
      .where(eq(users.id, targetId));

    await db.insert(notifications).values({
      userId: targetId,
      type: 'account_status',
      title: nextStatus === 'active' ? 'Account activated' : 'Account suspended',
      message:
        nextStatus === 'active'
          ? 'Your Simply Campus account is active.'
          : 'Your Simply Campus account has been suspended by an administrator.',
      isRead: false,
    });

    await db.insert(activityLogs).values({
      actorId: req.currentUser!.id,
      action: `user_status_${nextStatus}`,
      targetType: 'user',
      targetId: String(targetId),
      metadata: { status: nextStatus },
    });

    return res.json({ ok: true, status: nextStatus });
  } catch (error) {
    console.error('Admin update user status error:', error);
    return res.status(500).json({ error: 'Unable to update user status.' });
  }
});

router.patch('/users/:id/role', async (req: AuthRequest, res) => {
  try {
    const targetId = parseInt(String(req.params.id), 10);
    const nextRole = req.body.role === 'admin' ? 'admin' : 'student';
    const permissionLevel =
      req.body.permissionLevel === 'super_admin' ? 'super_admin' : 'moderator';

    if (!Number.isFinite(targetId)) {
      return res.status(400).json({ error: 'Invalid user ID.' });
    }
    if (targetId === req.currentUser!.id && nextRole !== 'admin') {
      return res.status(400).json({ error: 'You cannot remove your own admin privileges.' });
    }

    await db
      .update(users)
      .set({ role: nextRole, updatedAt: new Date() })
      .where(eq(users.id, targetId));

    if (nextRole === 'admin') {
      await db
        .insert(adminUsers)
        .values({
          userId: targetId,
          permissionLevel,
          grantedBy: req.currentUser!.id,
        })
        .onConflictDoUpdate({
          target: adminUsers.userId,
          set: { permissionLevel },
        });
    } else {
      await db.delete(adminUsers).where(eq(adminUsers.userId, targetId));
    }

    await db.insert(activityLogs).values({
      actorId: req.currentUser!.id,
      action: `user_role_${nextRole}`,
      targetType: 'user',
      targetId: String(targetId),
      metadata: { role: nextRole, permissionLevel },
    });

    return res.json({ ok: true, role: nextRole });
  } catch (error) {
    console.error('Admin update role error:', error);
    return res.status(500).json({ error: 'Unable to update user role.' });
  }
});

router.delete('/users/:id', async (req: AuthRequest, res) => {
  try {
    const targetId = parseInt(String(req.params.id), 10);
    if (!Number.isFinite(targetId)) {
      return res.status(400).json({ error: 'Invalid user ID.' });
    }
    if (targetId === req.currentUser!.id) {
      return res.status(400).json({ error: 'You cannot delete your own account.' });
    }
    await db.delete(users).where(eq(users.id, targetId));
    await db.insert(activityLogs).values({
      actorId: req.currentUser!.id,
      action: 'user_deleted',
      targetType: 'user',
      targetId: String(targetId),
      metadata: {},
    });
    return res.json({ ok: true });
  } catch (error) {
    console.error('Admin delete user error:', error);
    return res.status(500).json({ error: 'Unable to delete user.' });
  }
});

router.get('/projects', async (req, res) => {
  try {
    const search = sanitizeText(String(req.query.search || ''), 120).toLowerCase();
    const statusFilter = sanitizeText(String(req.query.status || ''), 30);

    const rows = await db
      .select({
        project: projects,
        categoryName: projectCategories.name,
        authorName: userProfiles.fullName,
        authorCollege: userProfiles.collegeName,
      })
      .from(projects)
      .innerJoin(projectCategories, eq(projects.categoryId, projectCategories.id))
      .leftJoin(userProfiles, eq(projects.authorId, userProfiles.userId))
      .orderBy(desc(projects.createdAt));

    const filtered = rows.filter((r) => {
      if (statusFilter && r.project.status !== statusFilter) return false;
      if (search) {
        const hay = [r.project.title, r.authorName, r.authorCollege, r.categoryName]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(search)) return false;
      }
      return true;
    });

    return res.json({
      projects: filtered.map((r) => ({
        ...r.project,
        categoryName: r.categoryName,
        authorName: r.authorName || 'Student Builder',
        authorCollege: r.authorCollege || '',
      })),
    });
  } catch (error) {
    console.error('Admin projects error:', error);
    return res.status(500).json({ error: 'Unable to load projects.' });
  }
});

router.patch('/projects/:id/moderate', async (req: AuthRequest, res) => {
  try {
    const projectId = parseInt(String(req.params.id), 10);
    if (!Number.isFinite(projectId)) {
      return res.status(400).json({ error: 'Invalid project ID.' });
    }

    const existing = await db
      .select()
      .from(projects)
      .where(eq(projects.id, projectId))
      .limit(1);
    if (!existing.length) {
      return res.status(404).json({ error: 'Project not found.' });
    }

    const updates: Partial<typeof projects.$inferInsert> = { updatedAt: new Date() };
    if (typeof req.body.isFeatured === 'boolean') {
      updates.isFeatured = req.body.isFeatured;
    }
    if (['published', 'draft', 'removed', 'flagged'].includes(String(req.body.status))) {
      updates.status = String(req.body.status);
    }

    const [updated] = await db
      .update(projects)
      .set(updates)
      .where(eq(projects.id, projectId))
      .returning();

    if (updates.status && updates.status !== existing[0].status) {
      await db.insert(notifications).values({
        userId: existing[0].authorId,
        type: 'moderation',
        title: 'Project moderation update',
        message: `Your project "${existing[0].title}" status was updated to ${updates.status}.`,
        relatedProjectId: projectId,
        isRead: false,
      });
    }

    await db.insert(activityLogs).values({
      actorId: req.currentUser!.id,
      action: 'project_moderated',
      targetType: 'project',
      targetId: String(projectId),
      metadata: updates as Record<string, unknown>,
    });

    return res.json({ project: updated });
  } catch (error) {
    console.error('Moderate project error:', error);
    return res.status(500).json({ error: 'Unable to moderate project.' });
  }
});

router.post('/categories', async (req: AuthRequest, res) => {
  try {
    const name = sanitizeText(String(req.body.name || ''), 80);
    const description = sanitizeText(String(req.body.description || ''), 300);
    const slug = slugify(name);
    if (!name || !slug) {
      return res.status(400).json({ error: 'Category name is required.' });
    }

    const [created] = await db
      .insert(projectCategories)
      .values({ name, slug, description })
      .returning();

    await db.insert(activityLogs).values({
      actorId: req.currentUser!.id,
      action: 'category_created',
      targetType: 'category',
      targetId: String(created.id),
      metadata: { name },
    });

    return res.status(201).json({ category: created });
  } catch (error) {
    console.error('Create category error:', error);
    return res.status(409).json({ error: 'Category already exists or cannot be created.' });
  }
});

router.put('/categories/:id', async (req: AuthRequest, res) => {
  try {
    const id = parseInt(String(req.params.id), 10);
    const name = sanitizeText(String(req.body.name || ''), 80);
    const description = sanitizeText(String(req.body.description || ''), 300);
    if (!Number.isFinite(id) || !name) {
      return res.status(400).json({ error: 'Category ID and name are required.' });
    }
    const [updated] = await db
      .update(projectCategories)
      .set({ name, slug: slugify(name), description })
      .where(eq(projectCategories.id, id))
      .returning();

    return res.json({ category: updated });
  } catch (error) {
    console.error('Update category error:', error);
    return res.status(500).json({ error: 'Unable to update category.' });
  }
});

router.delete('/categories/:id', async (req: AuthRequest, res) => {
  try {
    const id = parseInt(String(req.params.id), 10);
    const used = await db
      .select({ value: count() })
      .from(projects)
      .where(eq(projects.categoryId, id));

    if ((used[0]?.value || 0) > 0) {
      return res.status(409).json({
        error: 'Cannot remove a category that is currently assigned to existing projects.',
      });
    }

    await db.delete(projectCategories).where(eq(projectCategories.id, id));
    return res.json({ ok: true });
  } catch (error) {
    console.error('Delete category error:', error);
    return res.status(500).json({ error: 'Unable to delete category.' });
  }
});

router.get('/reports', async (_req, res) => {
  try {
    const [projReports, flaggedRecs] = await Promise.all([
      db
        .select({
          report: projectReports,
          projectTitle: projects.title,
          reporterName: userProfiles.fullName,
        })
        .from(projectReports)
        .innerJoin(projects, eq(projectReports.projectId, projects.id))
        .leftJoin(userProfiles, eq(projectReports.reporterId, userProfiles.userId))
        .orderBy(desc(projectReports.createdAt)),
      db
        .select({
          rec: projectRecommendations,
          projectTitle: projects.title,
          senderName: userProfiles.fullName,
        })
        .from(projectRecommendations)
        .innerJoin(projects, eq(projectRecommendations.projectId, projects.id))
        .leftJoin(userProfiles, eq(projectRecommendations.senderId, userProfiles.userId))
        .where(eq(projectRecommendations.isReported, true))
        .orderBy(desc(projectRecommendations.createdAt)),
    ]);

    return res.json({
      projectReports: projReports.map((r) => ({
        ...r.report,
        projectTitle: r.projectTitle,
        reporterName: r.reporterName || 'Student',
      })),
      reportedRecommendations: flaggedRecs.map((r) => ({
        ...r.rec,
        projectTitle: r.projectTitle,
        senderName: r.senderName || 'Student',
      })),
    });
  } catch (error) {
    console.error('Admin reports error:', error);
    return res.status(500).json({ error: 'Unable to load reports.' });
  }
});

router.patch('/reports/:id', async (req: AuthRequest, res) => {
  try {
    const id = parseInt(String(req.params.id), 10);
    const status = ['pending', 'reviewed', 'resolved', 'dismissed'].includes(String(req.body.status))
      ? String(req.body.status)
      : 'resolved';
    const adminNote = sanitizeText(String(req.body.adminNote || ''), 500);

    const [updated] = await db
      .update(projectReports)
      .set({
        status,
        adminNote,
        resolvedAt: status === 'resolved' || status === 'dismissed' ? new Date() : null,
      })
      .where(eq(projectReports.id, id))
      .returning();

    await db.insert(activityLogs).values({
      actorId: req.currentUser!.id,
      action: `report_${status}`,
      targetType: 'report',
      targetId: String(id),
      metadata: { adminNote },
    });

    return res.json({ report: updated });
  } catch (error) {
    console.error('Resolve report error:', error);
    return res.status(500).json({ error: 'Unable to update report.' });
  }
});

router.patch('/recommendations/:id/moderate', async (req: AuthRequest, res) => {
  try {
    const id = parseInt(String(req.params.id), 10);
    const status = req.body.status === 'hidden' ? 'hidden' : 'active';
    await db
      .update(projectRecommendations)
      .set({ status, isReported: false })
      .where(eq(projectRecommendations.id, id));
    return res.json({ ok: true });
  } catch (error) {
    console.error('Moderate recommendation error:', error);
    return res.status(500).json({ error: 'Unable to moderate recommendation.' });
  }
});

router.get('/support', async (_req, res) => {
  try {
    const items = await db
      .select()
      .from(supportRequests)
      .orderBy(desc(supportRequests.createdAt))
      .limit(100);
    return res.json({ supportRequests: items });
  } catch (error) {
    console.error('Admin support list error:', error);
    return res.status(500).json({ error: 'Unable to load support requests.' });
  }
});

router.patch('/support/:id', async (req, res) => {
  try {
    const id = parseInt(String(req.params.id), 10);
    const status = ['open', 'in_progress', 'resolved'].includes(String(req.body.status))
      ? String(req.body.status)
      : 'resolved';
    const [updated] = await db
      .update(supportRequests)
      .set({ status })
      .where(eq(supportRequests.id, id))
      .returning();
    return res.json({ supportRequest: updated });
  } catch (error) {
    console.error('Admin support update error:', error);
    return res.status(500).json({ error: 'Unable to update support request.' });
  }
});

router.get('/logs', async (_req, res) => {
  try {
    const logs = await db
      .select({
        log: activityLogs,
        actorName: userProfiles.fullName,
        actorEmail: users.email,
      })
      .from(activityLogs)
      .leftJoin(users, eq(activityLogs.actorId, users.id))
      .leftJoin(userProfiles, eq(users.id, userProfiles.userId))
      .orderBy(desc(activityLogs.createdAt))
      .limit(100);

    return res.json({
      logs: logs.map((l) => ({
        ...l.log,
        actorName: l.actorName || l.actorEmail || 'System',
      })),
    });
  } catch (error) {
    console.error('Admin logs error:', error);
    return res.status(500).json({ error: 'Unable to load activity logs.' });
  }
});

router.post('/announcements', async (req: AuthRequest, res) => {
  try {
    const title = sanitizeText(String(req.body.title || ''), 160);
    const message = sanitizeText(String(req.body.message || ''), 800);
    if (!title || !message) {
      return res.status(400).json({ error: 'Announcement title and message are required.' });
    }

    const activeUsers = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.status, 'active'));

    if (activeUsers.length) {
      await db.insert(notifications).values(
        activeUsers.map((u) => ({
          userId: u.id,
          type: 'announcement',
          title,
          message,
          isRead: false,
        }))
      );
    }

    await db.insert(activityLogs).values({
      actorId: req.currentUser!.id,
      action: 'announcement_broadcast',
      targetType: 'system',
      targetId: 'all',
      metadata: { title, recipientCount: activeUsers.length },
    });

    return res.status(201).json({ ok: true, count: activeUsers.length });
  } catch (error) {
    console.error('Broadcast announcement error:', error);
    return res.status(500).json({ error: 'Unable to send announcement.' });
  }
});

export default router;
