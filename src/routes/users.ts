import { Router } from 'express';
import { and, desc, eq, inArray, ne } from 'drizzle-orm';
import { db } from '../db/index.ts';
import {
  notifications,
  projectCategories,
  projectLikes,
  projectRecommendations,
  projects,
  projectTeamMembers,
  savedProjects,
  supportRequests,
  userProfiles,
  users,
} from '../db/schema.ts';
import { AuthRequest, loadUserById, optionalAuth, requireAuth } from '../middleware/auth.ts';
import {
  applyProfilePrivacy,
  isValidEmail,
  isValidHttpUrl,
  isValidMobileNumber,
  normalizeSafeUrl,
  sanitizeText,
} from '../utils/validation.ts';

const router = Router();

router.get('/users/:id/profile', optionalAuth, async (req: AuthRequest, res) => {
  try {
    const userId = parseInt(String(req.params.id), 10);
    if (!Number.isFinite(userId)) {
      return res.status(400).json({ error: 'Invalid user ID.' });
    }

    const rows = await db
      .select({
        user: users,
        profile: userProfiles,
      })
      .from(users)
      .leftJoin(userProfiles, eq(users.id, userProfiles.userId))
      .where(eq(users.id, userId))
      .limit(1);

    if (!rows.length) {
      return res.status(404).json({ error: 'Student profile not found.' });
    }

    const { user, profile } = rows[0];
    const isOwnerOrAdmin =
      req.currentUser?.id === user.id || req.currentUser?.role === 'admin';

    const privacyContact = applyProfilePrivacy({
      email: user.email,
      mobileNumber: profile?.mobileNumber || '',
      rollNumber: profile?.rollNumber || null,
      showEmail: profile?.showEmail ?? false,
      showMobile: profile?.showMobile ?? false,
      showRollNumber: profile?.showRollNumber ?? true,
      viewerIsOwnerOrAdmin: isOwnerOrAdmin,
    });

    const publishedProjects = await db
      .select({
        id: projects.id,
        title: projects.title,
        shortDescription: projects.shortDescription,
        projectType: projects.projectType,
        likesCount: projects.likesCount,
        publishedAt: projects.publishedAt,
        categoryName: projectCategories.name,
      })
      .from(projects)
      .innerJoin(projectCategories, eq(projects.categoryId, projectCategories.id))
      .where(and(eq(projects.authorId, userId), eq(projects.status, 'published')))
      .orderBy(desc(projects.publishedAt));

    const teamParticipations = await db
      .select({
        id: projects.id,
        title: projects.title,
        shortDescription: projects.shortDescription,
        likesCount: projects.likesCount,
        publishedAt: projects.publishedAt,
        categoryName: projectCategories.name,
        memberRole: projectTeamMembers.role,
        authorId: projects.authorId,
      })
      .from(projectTeamMembers)
      .innerJoin(projects, eq(projectTeamMembers.projectId, projects.id))
      .innerJoin(projectCategories, eq(projects.categoryId, projectCategories.id))
      .where(
        and(
          eq(projectTeamMembers.memberUserId, userId),
          eq(projects.status, 'published'),
          ne(projects.authorId, userId)
        )
      )
      .orderBy(desc(projects.publishedAt));

    const totalLikesReceived = publishedProjects.reduce((acc, p) => acc + p.likesCount, 0);

    return res.json({
      profile: {
        id: user.id,
        fullName: profile?.fullName || 'Student Innovator',
        collegeName: profile?.collegeName || '',
        department: profile?.department || '',
        avatarUrl: profile?.avatarUrl || '',
        bio: profile?.bio || '',
        linkedinUrl: profile?.linkedinUrl || '',
        githubUrl: profile?.githubUrl || '',
        portfolioUrl: profile?.portfolioUrl || '',
        email: privacyContact.email,
        mobileNumber: privacyContact.mobileNumber,
        rollNumber: privacyContact.rollNumber,
        totalLikesReceived,
        publishedProjects,
        teamParticipations,
      },
    });
  } catch (error) {
    console.error('Error fetching student profile:', error);
    return res.status(500).json({ error: 'Unable to load student profile.' });
  }
});

router.put('/profile', requireAuth, async (req: AuthRequest, res) => {
  try {
    const fullName = sanitizeText(String(req.body.fullName || ''), 120);
    const collegeName = sanitizeText(String(req.body.collegeName || ''), 160);
    const rollNumberRaw = sanitizeText(String(req.body.rollNumber || ''), 60).toUpperCase();
    const rollNumber = rollNumberRaw || null;
    const department = sanitizeText(String(req.body.department || ''), 120);
    const mobileNumber = sanitizeText(String(req.body.mobileNumber || ''), 30);
    const bio = sanitizeText(String(req.body.bio || ''), 600);
    const linkedinUrl = String(req.body.linkedinUrl || '').trim();
    const githubUrl = String(req.body.githubUrl || '').trim();
    const portfolioUrl = String(req.body.portfolioUrl || '').trim();
    const avatarUrlRaw = String(req.body.avatarUrl || '').trim();

    if (!fullName) {
      return res.status(400).json({ error: 'Full name is required.' });
    }
    if (mobileNumber && !isValidMobileNumber(mobileNumber)) {
      return res.status(400).json({ error: 'Please enter a valid 10 to 15 digit mobile number.' });
    }
    if (!isValidHttpUrl(linkedinUrl, false)) {
      return res.status(400).json({ error: 'LinkedIn URL must start with http:// or https://.' });
    }
    if (!isValidHttpUrl(githubUrl, false)) {
      return res.status(400).json({ error: 'GitHub URL must start with http:// or https://.' });
    }
    if (!isValidHttpUrl(portfolioUrl, false)) {
      return res.status(400).json({ error: 'Portfolio URL must start with http:// or https://.' });
    }

    let avatarUrl = req.currentUser!.profile.avatarUrl;
    if (avatarUrlRaw === '') {
      avatarUrl = '';
    } else if (
      avatarUrlRaw.startsWith('data:image/png;base64,') ||
      avatarUrlRaw.startsWith('data:image/jpeg;base64,') ||
      avatarUrlRaw.startsWith('data:image/webp;base64,')
    ) {
      if (avatarUrlRaw.length > 1_400_000) {
        return res.status(400).json({ error: 'Profile image must be smaller than 1 MB.' });
      }
      avatarUrl = avatarUrlRaw;
    } else if (isValidHttpUrl(avatarUrlRaw, true)) {
      avatarUrl = normalizeSafeUrl(avatarUrlRaw);
    } else {
      return res.status(400).json({ error: 'Invalid profile picture format.' });
    }

    if (rollNumber) {
      const existingRoll = await db
        .select({ userId: userProfiles.userId })
        .from(userProfiles)
        .where(and(eq(userProfiles.rollNumber, rollNumber), ne(userProfiles.userId, req.currentUser!.id)))
        .limit(1);
      if (existingRoll.length) {
        return res.status(409).json({ error: 'This roll number is already linked to another account.' });
      }
    }

    await db
      .update(userProfiles)
      .set({
        fullName,
        collegeName,
        rollNumber,
        department,
        mobileNumber,
        bio,
        avatarUrl,
        linkedinUrl: normalizeSafeUrl(linkedinUrl),
        githubUrl: normalizeSafeUrl(githubUrl),
        portfolioUrl: normalizeSafeUrl(portfolioUrl),
        showEmail: Boolean(req.body.showEmail),
        showMobile: Boolean(req.body.showMobile),
        showRollNumber: Boolean(req.body.showRollNumber),
        updatedAt: new Date(),
      })
      .where(eq(userProfiles.userId, req.currentUser!.id));

    const updated = await loadUserById(req.currentUser!.id);
    return res.json({ user: updated });
  } catch (error) {
    console.error('Error updating profile:', error);
    return res.status(500).json({ error: 'Unable to update profile.' });
  }
});

router.get('/dashboard', requireAuth, async (req: AuthRequest, res) => {
  try {
    const uid = req.currentUser!.id;

    const myAllProjects = await db
      .select({
        project: projects,
        categoryName: projectCategories.name,
      })
      .from(projects)
      .innerJoin(projectCategories, eq(projects.categoryId, projectCategories.id))
      .where(eq(projects.authorId, uid))
      .orderBy(desc(projects.updatedAt));

    const published = myAllProjects.filter((p) => p.project.status === 'published');
    const drafts = myAllProjects.filter((p) => p.project.status === 'draft');

    const myProjectIds = myAllProjects.map((p) => p.project.id);

    const savedRows = await db
      .select({
        project: projects,
        categoryName: projectCategories.name,
        authorName: userProfiles.fullName,
        authorCollege: userProfiles.collegeName,
      })
      .from(savedProjects)
      .innerJoin(projects, eq(savedProjects.projectId, projects.id))
      .innerJoin(projectCategories, eq(projects.categoryId, projectCategories.id))
      .leftJoin(userProfiles, eq(projects.authorId, userProfiles.userId))
      .where(and(eq(savedProjects.userId, uid), eq(projects.status, 'published')))
      .orderBy(desc(savedProjects.createdAt));

    let receivedLikes: Array<{
      projectId: number;
      projectTitle: string;
      likerId: number;
      likerName: string;
      likerCollege: string;
      createdAt: Date;
    }> = [];

    let receivedRecommendations: Array<{
      id: number;
      projectId: number;
      projectTitle: string;
      senderName: string;
      senderCollege: string;
      remark: string;
      isReported: boolean;
      createdAt: Date;
    }> = [];

    if (myProjectIds.length) {
      const [likeRows, recRows] = await Promise.all([
        db
          .select({
            projectId: projectLikes.projectId,
            projectTitle: projects.title,
            likerId: projectLikes.userId,
            likerName: userProfiles.fullName,
            likerCollege: userProfiles.collegeName,
            createdAt: projectLikes.createdAt,
          })
          .from(projectLikes)
          .innerJoin(projects, eq(projectLikes.projectId, projects.id))
          .leftJoin(userProfiles, eq(projectLikes.userId, userProfiles.userId))
          .where(inArray(projectLikes.projectId, myProjectIds))
          .orderBy(desc(projectLikes.createdAt))
          .limit(50),
        db
          .select({
            id: projectRecommendations.id,
            projectId: projectRecommendations.projectId,
            projectTitle: projects.title,
            senderName: userProfiles.fullName,
            senderCollege: userProfiles.collegeName,
            remark: projectRecommendations.remark,
            isReported: projectRecommendations.isReported,
            createdAt: projectRecommendations.createdAt,
          })
          .from(projectRecommendations)
          .innerJoin(projects, eq(projectRecommendations.projectId, projects.id))
          .leftJoin(userProfiles, eq(projectRecommendations.senderId, userProfiles.userId))
          .where(
            and(
              inArray(projectRecommendations.projectId, myProjectIds),
              eq(projectRecommendations.status, 'active')
            )
          )
          .orderBy(desc(projectRecommendations.createdAt)),
      ]);

      receivedLikes = likeRows.map((l) => ({
        ...l,
        likerName: l.likerName || 'Verified Student',
        likerCollege: l.likerCollege || '',
      }));

      receivedRecommendations = recRows.map((r) => ({
        ...r,
        senderName: r.senderName || 'Verified Student',
        senderCollege: r.senderCollege || '',
      }));
    }

    const totalLikesReceived = published.reduce((acc, p) => acc + p.project.likesCount, 0);
    const mostAppreciated = [...published].sort(
      (a, b) => b.project.likesCount - a.project.likesCount
    )[0];

    return res.json({
      overview: {
        totalPublished: published.length,
        totalDrafts: drafts.length,
        totalLikesReceived,
        totalRecommendationsReceived: receivedRecommendations.length,
        mostAppreciatedProject: mostAppreciated
          ? {
              id: mostAppreciated.project.id,
              title: mostAppreciated.project.title,
              likesCount: mostAppreciated.project.likesCount,
            }
          : null,
      },
      myProjects: published.map((p) => ({
        ...p.project,
        categoryName: p.categoryName,
      })),
      draftProjects: drafts.map((p) => ({
        ...p.project,
        categoryName: p.categoryName,
      })),
      savedProjects: savedRows.map((s) => ({
        ...s.project,
        categoryName: s.categoryName,
        authorName: s.authorName || 'Student Builder',
        authorCollege: s.authorCollege || '',
      })),
      receivedLikes,
      receivedRecommendations,
    });
  } catch (error) {
    console.error('Error loading user dashboard:', error);
    return res.status(500).json({ error: 'Unable to load dashboard.' });
  }
});

router.get('/notifications', requireAuth, async (req: AuthRequest, res) => {
  try {
    const items = await db
      .select()
      .from(notifications)
      .where(eq(notifications.userId, req.currentUser!.id))
      .orderBy(desc(notifications.createdAt))
      .limit(50);

    return res.json({ notifications: items });
  } catch (error) {
    console.error('Error loading notifications:', error);
    return res.status(500).json({ error: 'Unable to load notifications.' });
  }
});

router.post('/notifications/:id/read', requireAuth, async (req: AuthRequest, res) => {
  try {
    const id = parseInt(String(req.params.id), 10);
    if (!Number.isFinite(id)) {
      return res.status(400).json({ error: 'Invalid notification ID.' });
    }
    await db
      .update(notifications)
      .set({ isRead: true })
      .where(and(eq(notifications.id, id), eq(notifications.userId, req.currentUser!.id)));
    return res.json({ ok: true });
  } catch (error) {
    console.error('Mark notification read error:', error);
    return res.status(500).json({ error: 'Unable to update notification.' });
  }
});

router.post('/notifications/read-all', requireAuth, async (req: AuthRequest, res) => {
  try {
    await db
      .update(notifications)
      .set({ isRead: true })
      .where(eq(notifications.userId, req.currentUser!.id));
    return res.json({ ok: true });
  } catch (error) {
    console.error('Mark all notifications read error:', error);
    return res.status(500).json({ error: 'Unable to update notifications.' });
  }
});

router.post('/support', optionalAuth, async (req: AuthRequest, res) => {
  try {
    const email = sanitizeText(String(req.body.email || req.currentUser?.email || ''), 160).toLowerCase();
    const type = ['password_recovery', 'complaint', 'contact'].includes(String(req.body.type))
      ? String(req.body.type)
      : 'contact';
    const subject = sanitizeText(String(req.body.subject || ''), 200);
    const message = sanitizeText(String(req.body.message || ''), 2000);

    if (!isValidEmail(email) || !subject || !message) {
      return res.status(400).json({ error: 'Valid email, subject, and message are required.' });
    }

    await db.insert(supportRequests).values({
      email,
      userId: req.currentUser?.id || null,
      type,
      subject,
      message,
      status: 'open',
    });

    return res.status(201).json({ ok: true, message: 'Support request submitted.' });
  } catch (error) {
    console.error('Support submission error:', error);
    return res.status(500).json({ error: 'Unable to submit support request.' });
  }
});

export default router;
