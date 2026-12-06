import { Router } from 'express';
import { and, asc, desc, eq, inArray, sql } from 'drizzle-orm';
import { db } from '../db/index.ts';
import {
  activityLogs,
  notifications,
  projectCategories,
  projectLikes,
  projectRecommendations,
  projectReports,
  projects,
  projectTeamMembers,
  projectTechnologies,
  savedProjects,
  technologies,
  userProfiles,
  users,
} from '../db/schema.ts';
import { AuthRequest, optionalAuth, requireAuth } from '../middleware/auth.ts';
import {
  applyProfilePrivacy,
  compareProjectsByPopularity,
  isValidHttpUrl,
  normalizeSafeUrl,
  sanitizeText,
  slugify,
} from '../utils/validation.ts';
import { matchesProjectSearch } from '../utils/projectSearch.ts';

const router = Router();

async function hydratePublicProjectCards(
  projectRows: Array<{
    project: typeof projects.$inferSelect;
    category: typeof projectCategories.$inferSelect;
    authorProfile: typeof userProfiles.$inferSelect | null;
  }>,
  viewerId?: number
) {
  if (!projectRows.length) return [];

  const projectIds = projectRows.map((r) => r.project.id);

  const techRows = await db
    .select({
      projectId: projectTechnologies.projectId,
      name: technologies.name,
      slug: technologies.slug,
    })
    .from(projectTechnologies)
    .innerJoin(technologies, eq(projectTechnologies.technologyId, technologies.id))
    .where(inArray(projectTechnologies.projectId, projectIds));

  const techMap = new Map<number, string[]>();
  for (const row of techRows) {
    const list = techMap.get(row.projectId) || [];
    list.push(row.name);
    techMap.set(row.projectId, list);
  }

  let likedSet = new Set<number>();
  let savedSet = new Set<number>();
  if (viewerId) {
    const [likes, saves] = await Promise.all([
      db
        .select({ projectId: projectLikes.projectId })
        .from(projectLikes)
        .where(and(eq(projectLikes.userId, viewerId), inArray(projectLikes.projectId, projectIds))),
      db
        .select({ projectId: savedProjects.projectId })
        .from(savedProjects)
        .where(and(eq(savedProjects.userId, viewerId), inArray(savedProjects.projectId, projectIds))),
    ]);
    likedSet = new Set(likes.map((l) => l.projectId));
    savedSet = new Set(saves.map((s) => s.projectId));
  }

  return projectRows.map(({ project, category, authorProfile }) => ({
    id: project.id,
    title: project.title,
    shortDescription: project.shortDescription,
    category: {
      id: category.id,
      name: category.name,
      slug: category.slug,
    },
    technologies: techMap.get(project.id) || [],
    publisher: {
      id: project.authorId,
      fullName: authorProfile?.fullName || 'Student Builder',
      collegeName: authorProfile?.collegeName || 'Campus Innovator',
      department: authorProfile?.department || '',
      avatarUrl: authorProfile?.avatarUrl || '',
    },
    projectType: project.projectType,
    teamMemberCount: project.teamMemberCount,
    likesCount: project.likesCount,
    isFeatured: project.isFeatured,
    status: project.status,
    publishedAt: project.publishedAt,
    createdAt: project.createdAt,
    isLikedByMe: likedSet.has(project.id),
    isSavedByMe: savedSet.has(project.id),
  }));
}

router.get('/categories', async (_req, res) => {
  try {
    const cats = await db.select().from(projectCategories).orderBy(asc(projectCategories.id));
    return res.json({ categories: cats });
  } catch (error) {
    console.error('Failed to fetch categories:', error);
    return res.status(500).json({ error: 'Unable to load project categories.' });
  }
});

router.get('/filters', async (_req, res) => {
  try {
    const [cats, techs, publishedMeta] = await Promise.all([
      db.select().from(projectCategories).orderBy(asc(projectCategories.id)),
      db.select().from(technologies).orderBy(asc(technologies.name)),
      db
        .select({
          collegeName: userProfiles.collegeName,
          department: userProfiles.department,
        })
        .from(projects)
        .innerJoin(userProfiles, eq(projects.authorId, userProfiles.userId))
        .where(eq(projects.status, 'published')),
    ]);

    const colleges = Array.from(
      new Set(publishedMeta.map((m) => m.collegeName).filter(Boolean))
    ).sort();
    const departments = Array.from(
      new Set(publishedMeta.map((m) => m.department).filter(Boolean))
    ).sort();

    return res.json({
      categories: cats,
      technologies: techs,
      colleges,
      departments,
    });
  } catch (error) {
    console.error('Failed to load filter options:', error);
    return res.status(500).json({ error: 'Unable to load filter options.' });
  }
});

router.get('/projects', optionalAuth, async (req: AuthRequest, res) => {
  try {
    const search = sanitizeText(String(req.query.search || ''), 120).toLowerCase();
    const categoryFilter = sanitizeText(String(req.query.category || ''), 80);
    const collegeFilter = sanitizeText(String(req.query.college || ''), 160);
    const departmentFilter = sanitizeText(String(req.query.department || ''), 160);
    const techFilterRaw = sanitizeText(String(req.query.technology || ''), 200);
    const projectTypeFilter = sanitizeText(String(req.query.projectType || ''), 30);
    const sort = sanitizeText(String(req.query.sort || 'popular'), 30);
    const page = Math.max(1, parseInt(String(req.query.page || '1'), 10) || 1);
    const limit = Math.min(40, Math.max(1, parseInt(String(req.query.limit || '12'), 10) || 12));

    const rows = await db
      .select({
        project: projects,
        category: projectCategories,
        authorProfile: userProfiles,
      })
      .from(projects)
      .innerJoin(projectCategories, eq(projects.categoryId, projectCategories.id))
      .leftJoin(userProfiles, eq(projects.authorId, userProfiles.userId))
      .where(eq(projects.status, 'published'));

    const allHydrated = await hydratePublicProjectCards(rows, req.currentUser?.id);
    const projectRowById = new Map(rows.map((r) => [r.project.id, r.project]));

    const requestedTechs = techFilterRaw
      ? techFilterRaw
          .split(',')
          .map((t) => t.trim().toLowerCase())
          .filter(Boolean)
      : [];

    let filtered = allHydrated.filter((item) => {
      if (categoryFilter) {
        const matchCat =
          item.category.slug === categoryFilter.toLowerCase() ||
          String(item.category.id) === categoryFilter ||
          item.category.name.toLowerCase() === categoryFilter.toLowerCase();
        if (!matchCat) return false;
      }
      if (collegeFilter && item.publisher.collegeName.toLowerCase() !== collegeFilter.toLowerCase()) {
        return false;
      }
      if (departmentFilter && item.publisher.department.toLowerCase() !== departmentFilter.toLowerCase()) {
        return false;
      }
      if (projectTypeFilter && item.projectType !== projectTypeFilter) {
        return false;
      }
      if (requestedTechs.length) {
        const itemTechLower = item.technologies.map((t) => t.toLowerCase());
        const hasAll = requestedTechs.every((reqTech) =>
          itemTechLower.some((it) => it.includes(reqTech))
        );
        if (!hasAll) return false;
      }
      if (search) {
        const rawProject = projectRowById.get(item.id);
        const matches = matchesProjectSearch(
          {
            title: item.title,
            shortDescription: item.shortDescription,
            detailedDescription: rawProject?.detailedDescription,
            problemStatement: rawProject?.problemStatement,
            proposedSolution: rawProject?.proposedSolution,
            mainFeatures: rawProject?.mainFeatures,
            realWorldUseCases: rawProject?.realWorldUseCases,
            targetAudience: rawProject?.targetAudience,
            categoryName: item.category.name,
            publisherName: item.publisher.fullName,
            collegeName: item.publisher.collegeName,
            department: item.publisher.department,
            technologies: item.technologies,
            programmingLanguages: rawProject?.programmingLanguages,
            frameworks: rawProject?.frameworks,
            libraries: rawProject?.libraries,
            tools: rawProject?.tools,
            hardwareComponents: rawProject?.hardwareComponents,
          },
          search
        );
        if (!matches) return false;
      }
      return true;
    });

    if (sort === 'newest') {
      filtered.sort(
        (a, b) =>
          new Date(b.publishedAt || b.createdAt).getTime() -
          new Date(a.publishedAt || a.createdAt).getTime()
      );
    } else if (sort === 'oldest') {
      filtered.sort(
        (a, b) =>
          new Date(a.publishedAt || a.createdAt).getTime() -
          new Date(b.publishedAt || b.createdAt).getTime()
      );
    } else {
      // 'most_liked' and 'popular' rank by actual likes descending, then publication date descending
      filtered.sort(compareProjectsByPopularity);
    }

    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const offset = (page - 1) * limit;
    const paginated = filtered.slice(offset, offset + limit);

    return res.json({
      projects: paginated,
      pagination: {
        page,
        limit,
        total,
        totalPages,
      },
    });
  } catch (error) {
    console.error('Error listing projects:', error);
    return res.status(500).json({ error: 'Unable to load innovations right now.' });
  }
});

router.get('/projects/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const projectId = parseInt(String(req.params.id), 10);
    if (!Number.isFinite(projectId)) {
      return res.status(400).json({ error: 'Invalid project ID.' });
    }

    const rows = await db
      .select({
        project: projects,
        category: projectCategories,
        author: users,
        authorProfile: userProfiles,
      })
      .from(projects)
      .innerJoin(projectCategories, eq(projects.categoryId, projectCategories.id))
      .innerJoin(users, eq(projects.authorId, users.id))
      .leftJoin(userProfiles, eq(users.id, userProfiles.userId))
      .where(eq(projects.id, projectId))
      .limit(1);

    if (!rows.length) {
      return res.status(404).json({ error: 'Project not found.' });
    }

    const { project, category, author, authorProfile } = rows[0];
    const isOwner = req.currentUser!.id === project.authorId;
    const isAdmin = req.currentUser!.role === 'admin';

    if (project.status !== 'published' && !isOwner && !isAdmin) {
      return res.status(404).json({ error: 'Project not found.' });
    }

    const [techRows, teamRows, likedRow, savedRow] = await Promise.all([
      db
        .select({ name: technologies.name })
        .from(projectTechnologies)
        .innerJoin(technologies, eq(projectTechnologies.technologyId, technologies.id))
        .where(eq(projectTechnologies.projectId, projectId)),
      db
        .select()
        .from(projectTeamMembers)
        .where(eq(projectTeamMembers.projectId, projectId)),
      db
        .select({ id: projectLikes.id })
        .from(projectLikes)
        .where(and(eq(projectLikes.projectId, projectId), eq(projectLikes.userId, req.currentUser!.id)))
        .limit(1),
      db
        .select({ id: savedProjects.id })
        .from(savedProjects)
        .where(and(eq(savedProjects.projectId, projectId), eq(savedProjects.userId, req.currentUser!.id)))
        .limit(1),
    ]);

    const privacyContact = applyProfilePrivacy({
      email: author.email,
      mobileNumber: authorProfile?.mobileNumber || '',
      rollNumber: authorProfile?.rollNumber || null,
      showEmail: authorProfile?.showEmail ?? false,
      showMobile: authorProfile?.showMobile ?? false,
      showRollNumber: authorProfile?.showRollNumber ?? true,
      viewerIsOwnerOrAdmin: isOwner || isAdmin,
    });

    // Strict privacy: recommendations ONLY returned to project owner or admin
    let privateRecommendations: Array<{
      id: number;
      remark: string;
      senderName: string;
      senderCollege: string;
      isReported: boolean;
      createdAt: Date;
    }> = [];

    if (isOwner || isAdmin) {
      const recRows = await db
        .select({
          rec: projectRecommendations,
          senderProfile: userProfiles,
        })
        .from(projectRecommendations)
        .leftJoin(userProfiles, eq(projectRecommendations.senderId, userProfiles.userId))
        .where(
          and(
            eq(projectRecommendations.projectId, projectId),
            eq(projectRecommendations.status, 'active')
          )
        )
        .orderBy(desc(projectRecommendations.createdAt));

      privateRecommendations = recRows.map(({ rec, senderProfile }) => ({
        id: rec.id,
        remark: rec.remark,
        senderName: senderProfile?.fullName || 'Verified Student',
        senderCollege: senderProfile?.collegeName || '',
        isReported: rec.isReported,
        createdAt: rec.createdAt,
      }));
    }

    return res.json({
      project: {
        ...project,
        category: {
          id: category.id,
          name: category.name,
          slug: category.slug,
        },
        technologies: techRows.map((t) => t.name),
        teamMembers: teamRows,
        isLikedByMe: likedRow.length > 0,
        isSavedByMe: savedRow.length > 0,
        isOwner,
        publisher: {
          id: author.id,
          fullName: authorProfile?.fullName || 'Student Builder',
          collegeName: authorProfile?.collegeName || '',
          department: authorProfile?.department || '',
          avatarUrl: authorProfile?.avatarUrl || '',
          bio: authorProfile?.bio || '',
          linkedinUrl: authorProfile?.linkedinUrl || '',
          githubUrl: authorProfile?.githubUrl || '',
          portfolioUrl: authorProfile?.portfolioUrl || '',
          email: privacyContact.email,
          mobileNumber: privacyContact.mobileNumber,
          rollNumber: privacyContact.rollNumber,
        },
        recommendations: privateRecommendations,
      },
    });
  } catch (error) {
    console.error('Error loading project details:', error);
    return res.status(500).json({ error: 'Unable to load project details.' });
  }
});

async function syncProjectTechnologies(projectId: number, techNames: string[]) {
  await db.delete(projectTechnologies).where(eq(projectTechnologies.projectId, projectId));
  const uniqueNames = Array.from(
    new Set(
      techNames
        .map((t) => sanitizeText(t, 60))
        .filter((t) => t.length > 0)
    )
  ).slice(0, 25);

  for (const name of uniqueNames) {
    const slug = slugify(name);
    if (!slug) continue;
    let techRow = await db
      .select()
      .from(technologies)
      .where(eq(technologies.slug, slug))
      .limit(1);

    if (!techRow.length) {
      const inserted = await db
        .insert(technologies)
        .values({ name, slug })
        .onConflictDoNothing()
        .returning();
      if (inserted.length) {
        techRow = inserted;
      } else {
        techRow = await db.select().from(technologies).where(eq(technologies.slug, slug)).limit(1);
      }
    }

    if (techRow.length) {
      await db
        .insert(projectTechnologies)
        .values({ projectId, technologyId: techRow[0].id })
        .onConflictDoNothing();
    }
  }
}

async function syncTeamMembers(
  projectId: number,
  projectType: string,
  members: Array<{
    name?: string;
    rollNumber?: string;
    department?: string;
    email?: string;
    role?: string;
  }>
) {
  await db.delete(projectTeamMembers).where(eq(projectTeamMembers.projectId, projectId));
  if (projectType !== 'team' || !Array.isArray(members)) return;

  for (const m of members.slice(0, 20)) {
    const name = sanitizeText(String(m.name || ''), 120);
    if (!name) continue;
    const rollNumber = sanitizeText(String(m.rollNumber || ''), 60).toUpperCase();
    const department = sanitizeText(String(m.department || ''), 120);
    const email = sanitizeText(String(m.email || ''), 160).toLowerCase();
    const role = m.role === 'leader' ? 'leader' : 'member';

    let memberUserId: number | null = null;
    if (email) {
      const foundByEmail = await db
        .select({ id: users.id })
        .from(users)
        .where(eq(users.email, email))
        .limit(1);
      if (foundByEmail.length) memberUserId = foundByEmail[0].id;
    }
    if (!memberUserId && rollNumber) {
      const foundByRoll = await db
        .select({ userId: userProfiles.userId })
        .from(userProfiles)
        .where(eq(userProfiles.rollNumber, rollNumber))
        .limit(1);
      if (foundByRoll.length) memberUserId = foundByRoll[0].userId;
    }

    await db.insert(projectTeamMembers).values({
      projectId,
      memberUserId,
      name,
      rollNumber,
      department,
      email,
      role,
    });
  }
}

function validateProjectPayload(body: any) {
  const title = sanitizeText(String(body.title || ''), 160);
  const shortDescription = sanitizeText(String(body.shortDescription || ''), 360);
  const categoryId = parseInt(String(body.categoryId || ''), 10);
  const status = body.status === 'draft' ? 'draft' : 'published';

  if (!title || title.length < 3) {
    return { error: 'Project title must be at least 3 characters.' };
  }
  if (!shortDescription || shortDescription.length < 15) {
    return { error: 'Short description must be at least 15 characters.' };
  }
  if (!Number.isFinite(categoryId)) {
    return { error: 'Please select a valid project category.' };
  }

  const githubUrl = String(body.githubUrl || '').trim();
  const deployedUrl = String(body.deployedUrl || '').trim();
  const documentationUrl = String(body.documentationUrl || '').trim();
  const demoVideoUrl = String(body.demoVideoUrl || '').trim();

  if (!isValidHttpUrl(githubUrl, false)) {
    return { error: 'GitHub URL must be a valid http:// or https:// link.' };
  }
  if (!isValidHttpUrl(deployedUrl, false)) {
    return { error: 'Deployed URL must be a valid http:// or https:// link.' };
  }
  if (!isValidHttpUrl(documentationUrl, false)) {
    return { error: 'Documentation URL must be a valid http:// or https:// link.' };
  }
  if (!isValidHttpUrl(demoVideoUrl, false)) {
    return { error: 'Demo video URL must be a valid http:// or https:// link.' };
  }

  const screenshots = Array.isArray(body.screenshots)
    ? body.screenshots
        .filter((s: unknown): s is string => typeof s === 'string')
        .filter(
          (s: string) =>
            s.startsWith('data:image/png;base64,') ||
            s.startsWith('data:image/jpeg;base64,') ||
            s.startsWith('data:image/webp;base64,') ||
            isValidHttpUrl(s, true)
        )
        .slice(0, 4)
    : [];

  const projectType = body.projectType === 'team' ? 'team' : 'individual';
  const teamMemberCount =
    projectType === 'team'
      ? Math.max(2, Math.min(20, parseInt(String(body.teamMemberCount || '2'), 10) || 2))
      : 1;

  return {
    data: {
      title,
      shortDescription,
      categoryId,
      status,
      detailedDescription: sanitizeText(String(body.detailedDescription || ''), 6000),
      problemStatement: sanitizeText(String(body.problemStatement || ''), 3000),
      proposedSolution: sanitizeText(String(body.proposedSolution || ''), 3000),
      mainFeatures: sanitizeText(String(body.mainFeatures || ''), 3000),
      realWorldUseCases: sanitizeText(String(body.realWorldUseCases || ''), 3000),
      targetAudience: sanitizeText(String(body.targetAudience || ''), 1500),
      futureImprovements: sanitizeText(String(body.futureImprovements || ''), 2000),
      howItWorks: sanitizeText(String(body.howItWorks || ''), 4000),
      installationInstructions: sanitizeText(String(body.installationInstructions || ''), 4000),
      setupRequirements: sanitizeText(String(body.setupRequirements || ''), 2000),
      usageSteps: sanitizeText(String(body.usageSteps || ''), 4000),
      programmingLanguages: sanitizeText(String(body.programmingLanguages || ''), 500),
      frameworks: sanitizeText(String(body.frameworks || ''), 500),
      libraries: sanitizeText(String(body.libraries || ''), 500),
      tools: sanitizeText(String(body.tools || ''), 500),
      hardwareComponents: sanitizeText(String(body.hardwareComponents || ''), 1000),
      softwareRequirements: sanitizeText(String(body.softwareRequirements || ''), 1000),
      githubUrl: normalizeSafeUrl(githubUrl),
      deployedUrl: normalizeSafeUrl(deployedUrl),
      documentationUrl: normalizeSafeUrl(documentationUrl),
      demoVideoUrl: normalizeSafeUrl(demoVideoUrl),
      screenshots,
      projectType,
      teamMemberCount,
      teamLeaderName: sanitizeText(String(body.teamLeaderName || ''), 120),
      teamLeaderRollNumber: sanitizeText(String(body.teamLeaderRollNumber || ''), 60).toUpperCase(),
      teamLeaderDepartment: sanitizeText(String(body.teamLeaderDepartment || ''), 120),
      technologies: Array.isArray(body.technologies) ? body.technologies.map(String) : [],
      teamMembers: Array.isArray(body.teamMembers) ? body.teamMembers : [],
    },
  };
}

router.post('/projects', requireAuth, async (req: AuthRequest, res) => {
  try {
    const parsed = validateProjectPayload(req.body);
    if ('error' in parsed) {
      return res.status(400).json({ error: parsed.error });
    }

    const d = parsed.data;
    const catCheck = await db
      .select({ id: projectCategories.id })
      .from(projectCategories)
      .where(eq(projectCategories.id, d.categoryId))
      .limit(1);
    if (!catCheck.length) {
      return res.status(400).json({ error: 'Selected category does not exist.' });
    }

    const [created] = await db
      .insert(projects)
      .values({
        authorId: req.currentUser!.id,
        categoryId: d.categoryId,
        title: d.title,
        shortDescription: d.shortDescription,
        detailedDescription: d.detailedDescription,
        problemStatement: d.problemStatement,
        proposedSolution: d.proposedSolution,
        mainFeatures: d.mainFeatures,
        realWorldUseCases: d.realWorldUseCases,
        targetAudience: d.targetAudience,
        futureImprovements: d.futureImprovements,
        howItWorks: d.howItWorks,
        installationInstructions: d.installationInstructions,
        setupRequirements: d.setupRequirements,
        usageSteps: d.usageSteps,
        programmingLanguages: d.programmingLanguages,
        frameworks: d.frameworks,
        libraries: d.libraries,
        tools: d.tools,
        hardwareComponents: d.hardwareComponents,
        softwareRequirements: d.softwareRequirements,
        githubUrl: d.githubUrl,
        deployedUrl: d.deployedUrl,
        documentationUrl: d.documentationUrl,
        demoVideoUrl: d.demoVideoUrl,
        screenshots: d.screenshots,
        projectType: d.projectType,
        teamMemberCount: d.teamMemberCount,
        teamLeaderName: d.teamLeaderName,
        teamLeaderRollNumber: d.teamLeaderRollNumber,
        teamLeaderDepartment: d.teamLeaderDepartment,
        status: d.status,
        publishedAt: d.status === 'published' ? new Date() : null,
      })
      .returning();

    await syncProjectTechnologies(created.id, d.technologies);
    await syncTeamMembers(created.id, d.projectType, d.teamMembers);

    await db.insert(activityLogs).values({
      actorId: req.currentUser!.id,
      action: d.status === 'published' ? 'project_published' : 'project_draft_saved',
      targetType: 'project',
      targetId: String(created.id),
      metadata: { title: created.title },
    });

    return res.status(201).json({ project: created });
  } catch (error) {
    console.error('Error creating project:', error);
    return res.status(500).json({ error: 'Unable to save project.' });
  }
});

router.put('/projects/:id', requireAuth, async (req: AuthRequest, res) => {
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

    const isOwner = existing[0].authorId === req.currentUser!.id;
    const isAdmin = req.currentUser!.role === 'admin';
    if (!isOwner && !isAdmin) {
      return res.status(403).json({ error: 'You can only edit your own projects.' });
    }

    const parsed = validateProjectPayload(req.body);
    if ('error' in parsed) {
      return res.status(400).json({ error: parsed.error });
    }

    const d = parsed.data;
    const wasPublished = existing[0].status === 'published';
    const nextPublishedAt =
      d.status === 'published' ? existing[0].publishedAt || new Date() : existing[0].publishedAt;

    const [updated] = await db
      .update(projects)
      .set({
        categoryId: d.categoryId,
        title: d.title,
        shortDescription: d.shortDescription,
        detailedDescription: d.detailedDescription,
        problemStatement: d.problemStatement,
        proposedSolution: d.proposedSolution,
        mainFeatures: d.mainFeatures,
        realWorldUseCases: d.realWorldUseCases,
        targetAudience: d.targetAudience,
        futureImprovements: d.futureImprovements,
        howItWorks: d.howItWorks,
        installationInstructions: d.installationInstructions,
        setupRequirements: d.setupRequirements,
        usageSteps: d.usageSteps,
        programmingLanguages: d.programmingLanguages,
        frameworks: d.frameworks,
        libraries: d.libraries,
        tools: d.tools,
        hardwareComponents: d.hardwareComponents,
        softwareRequirements: d.softwareRequirements,
        githubUrl: d.githubUrl,
        deployedUrl: d.deployedUrl,
        documentationUrl: d.documentationUrl,
        demoVideoUrl: d.demoVideoUrl,
        screenshots: d.screenshots,
        projectType: d.projectType,
        teamMemberCount: d.teamMemberCount,
        teamLeaderName: d.teamLeaderName,
        teamLeaderRollNumber: d.teamLeaderRollNumber,
        teamLeaderDepartment: d.teamLeaderDepartment,
        status: d.status,
        publishedAt: !wasPublished && d.status === 'published' ? new Date() : nextPublishedAt,
        updatedAt: new Date(),
      })
      .where(eq(projects.id, projectId))
      .returning();

    await syncProjectTechnologies(projectId, d.technologies);
    await syncTeamMembers(projectId, d.projectType, d.teamMembers);

    await db.insert(activityLogs).values({
      actorId: req.currentUser!.id,
      action: 'project_updated',
      targetType: 'project',
      targetId: String(projectId),
      metadata: { title: updated.title },
    });

    return res.json({ project: updated });
  } catch (error) {
    console.error('Error updating project:', error);
    return res.status(500).json({ error: 'Unable to update project.' });
  }
});

router.delete('/projects/:id', requireAuth, async (req: AuthRequest, res) => {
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

    const isOwner = existing[0].authorId === req.currentUser!.id;
    const isAdmin = req.currentUser!.role === 'admin';
    if (!isOwner && !isAdmin) {
      return res.status(403).json({ error: 'You can only delete your own projects.' });
    }

    await db.delete(projects).where(eq(projects.id, projectId));
    await db.insert(activityLogs).values({
      actorId: req.currentUser!.id,
      action: 'project_deleted',
      targetType: 'project',
      targetId: String(projectId),
      metadata: { title: existing[0].title },
    });

    return res.json({ ok: true });
  } catch (error) {
    console.error('Error deleting project:', error);
    return res.status(500).json({ error: 'Unable to delete project.' });
  }
});

router.post('/projects/:id/like', requireAuth, async (req: AuthRequest, res) => {
  try {
    const projectId = parseInt(String(req.params.id), 10);
    if (!Number.isFinite(projectId)) {
      return res.status(400).json({ error: 'Invalid project ID.' });
    }

    const projectRow = await db
      .select()
      .from(projects)
      .where(eq(projects.id, projectId))
      .limit(1);

    if (!projectRow.length || projectRow[0].status !== 'published') {
      return res.status(404).json({ error: 'Published project not found.' });
    }

    // Rule 8: Users cannot like their own projects
    if (projectRow[0].authorId === req.currentUser!.id) {
      return res.status(400).json({ error: 'You cannot like your own project.' });
    }

    const existingLike = await db
      .select()
      .from(projectLikes)
      .where(and(eq(projectLikes.projectId, projectId), eq(projectLikes.userId, req.currentUser!.id)))
      .limit(1);

    let liked = false;
    if (existingLike.length) {
      await db
        .delete(projectLikes)
        .where(and(eq(projectLikes.projectId, projectId), eq(projectLikes.userId, req.currentUser!.id)));
      liked = false;
    } else {
      await db
        .insert(projectLikes)
        .values({ projectId, userId: req.currentUser!.id })
        .onConflictDoNothing();
      liked = true;

      await db.insert(notifications).values({
        userId: projectRow[0].authorId,
        type: 'like',
        title: 'Your innovation received appreciation',
        message: `${req.currentUser!.profile.fullName} liked "${projectRow[0].title}".`,
        relatedProjectId: projectId,
        isRead: false,
      });
    }

    const countResult = await db
      .select({ value: sql<number>`count(*)::int` })
      .from(projectLikes)
      .where(eq(projectLikes.projectId, projectId));
    const exactCount = countResult[0]?.value || 0;

    await db
      .update(projects)
      .set({ likesCount: exactCount })
      .where(eq(projects.id, projectId));

    return res.json({ liked, likesCount: exactCount });
  } catch (error) {
    console.error('Like toggle error:', error);
    return res.status(500).json({ error: 'Unable to update appreciation.' });
  }
});

router.post('/projects/:id/save', requireAuth, async (req: AuthRequest, res) => {
  try {
    const projectId = parseInt(String(req.params.id), 10);
    if (!Number.isFinite(projectId)) {
      return res.status(400).json({ error: 'Invalid project ID.' });
    }

    const existing = await db
      .select()
      .from(savedProjects)
      .where(and(eq(savedProjects.projectId, projectId), eq(savedProjects.userId, req.currentUser!.id)))
      .limit(1);

    if (existing.length) {
      await db
        .delete(savedProjects)
        .where(and(eq(savedProjects.projectId, projectId), eq(savedProjects.userId, req.currentUser!.id)));
      return res.json({ saved: false });
    }

    await db
      .insert(savedProjects)
      .values({ projectId, userId: req.currentUser!.id })
      .onConflictDoNothing();
    return res.json({ saved: true });
  } catch (error) {
    console.error('Save project error:', error);
    return res.status(500).json({ error: 'Unable to update saved state.' });
  }
});

router.post('/projects/:id/recommendations', requireAuth, async (req: AuthRequest, res) => {
  try {
    const projectId = parseInt(String(req.params.id), 10);
    if (!Number.isFinite(projectId)) {
      return res.status(400).json({ error: 'Invalid project ID.' });
    }

    const remark = sanitizeText(String(req.body.remark || ''), 1500);
    if (remark.length < 10) {
      return res.status(400).json({
        error: 'Recommendation remark must be at least 10 characters long.',
      });
    }

    const projectRow = await db
      .select()
      .from(projects)
      .where(eq(projects.id, projectId))
      .limit(1);

    if (!projectRow.length || projectRow[0].status !== 'published') {
      return res.status(404).json({ error: 'Project not found.' });
    }

    if (projectRow[0].authorId === req.currentUser!.id) {
      return res.status(400).json({
        error: 'You cannot submit a recommendation on your own project.',
      });
    }

    const [created] = await db
      .insert(projectRecommendations)
      .values({
        projectId,
        senderId: req.currentUser!.id,
        remark,
        status: 'active',
      })
      .returning();

    // Never include private remark text inside notifications!
    await db.insert(notifications).values({
      userId: projectRow[0].authorId,
      type: 'recommendation',
      title: 'New private recommendation received',
      message: `You received a private recommendation on "${projectRow[0].title}". Open your dashboard to view it.`,
      relatedProjectId: projectId,
      isRead: false,
    });

    return res.status(201).json({
      ok: true,
      id: created.id,
      message: 'Private recommendation sent to the project creator.',
    });
  } catch (error) {
    console.error('Submit recommendation error:', error);
    return res.status(500).json({ error: 'Unable to send recommendation.' });
  }
});

router.post('/recommendations/:id/report', requireAuth, async (req: AuthRequest, res) => {
  try {
    const recId = parseInt(String(req.params.id), 10);
    const reason = sanitizeText(String(req.body.reason || 'Inappropriate content'), 300);

    const rows = await db
      .select({
        rec: projectRecommendations,
        project: projects,
      })
      .from(projectRecommendations)
      .innerJoin(projects, eq(projectRecommendations.projectId, projects.id))
      .where(eq(projectRecommendations.id, recId))
      .limit(1);

    if (!rows.length) {
      return res.status(404).json({ error: 'Recommendation not found.' });
    }

    if (rows[0].project.authorId !== req.currentUser!.id && req.currentUser!.role !== 'admin') {
      return res.status(403).json({ error: 'Only the project owner can report this remark.' });
    }

    await db
      .update(projectRecommendations)
      .set({ isReported: true, reportReason: reason })
      .where(eq(projectRecommendations.id, recId));

    await db.insert(activityLogs).values({
      actorId: req.currentUser!.id,
      action: 'recommendation_reported',
      targetType: 'recommendation',
      targetId: String(recId),
      metadata: { reason, projectId: rows[0].project.id },
    });

    return res.json({ ok: true, message: 'Recommendation flagged for moderator review.' });
  } catch (error) {
    console.error('Report recommendation error:', error);
    return res.status(500).json({ error: 'Unable to report recommendation.' });
  }
});

router.post('/projects/:id/report', requireAuth, async (req: AuthRequest, res) => {
  try {
    const projectId = parseInt(String(req.params.id), 10);
    const reason = sanitizeText(String(req.body.reason || ''), 200);
    const details = sanitizeText(String(req.body.details || ''), 1000);

    if (!Number.isFinite(projectId) || !reason) {
      return res.status(400).json({ error: 'Please specify a reason for reporting.' });
    }

    const projectRow = await db
      .select()
      .from(projects)
      .where(eq(projects.id, projectId))
      .limit(1);

    if (!projectRow.length) {
      return res.status(404).json({ error: 'Project not found.' });
    }

    await db.insert(projectReports).values({
      projectId,
      reporterId: req.currentUser!.id,
      reason,
      details,
      status: 'pending',
    });

    await db.insert(notifications).values({
      userId: projectRow[0].authorId,
      type: 'report',
      title: 'Project flagged for moderation review',
      message: `Your project "${projectRow[0].title}" was reported and is queued for review.`,
      relatedProjectId: projectId,
      isRead: false,
    });

    return res.status(201).json({ ok: true, message: 'Report submitted for review.' });
  } catch (error) {
    console.error('Report project error:', error);
    return res.status(500).json({ error: 'Unable to submit report.' });
  }
});

export default router;
