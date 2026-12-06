import { relations } from 'drizzle-orm';
import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

// 1. users
export const users = pgTable(
  'users',
  {
    id: serial('id').primaryKey(),
    uid: text('uid').notNull().unique(),
    email: text('email').notNull().unique(),
    passwordHash: text('password_hash'),
    role: text('role').notNull().default('student'), // 'student' | 'admin'
    status: text('status').notNull().default('active'), // 'active' | 'suspended'
    emailVerified: boolean('email_verified').notNull().default(false),
    verificationToken: text('verification_token'),
    resetToken: text('reset_token'),
    resetTokenExpiresAt: timestamp('reset_token_expires_at'),
    authProvider: text('auth_provider').notNull().default('email'), // 'email' | 'google'
    lastLoginAt: timestamp('last_login_at'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    index('idx_users_email').on(table.email),
    index('idx_users_role').on(table.role),
    index('idx_users_status').on(table.status),
  ]
);

// 2. user_profiles
export const userProfiles = pgTable(
  'user_profiles',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull()
      .unique(),
    fullName: text('full_name').notNull(),
    collegeName: text('college_name').notNull().default(''),
    rollNumber: text('roll_number').unique(),
    department: text('department').notNull().default(''),
    mobileNumber: text('mobile_number').notNull().default(''),
    avatarUrl: text('avatar_url').notNull().default(''),
    bio: text('bio').notNull().default(''),
    linkedinUrl: text('linkedin_url').notNull().default(''),
    githubUrl: text('github_url').notNull().default(''),
    portfolioUrl: text('portfolio_url').notNull().default(''),
    showEmail: boolean('show_email').notNull().default(false),
    showMobile: boolean('show_mobile').notNull().default(false),
    showRollNumber: boolean('show_roll_number').notNull().default(true),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    index('idx_user_profiles_college').on(table.collegeName),
    index('idx_user_profiles_department').on(table.department),
  ]
);

// 3. project_categories
export const projectCategories = pgTable('project_categories', {
  id: serial('id').primaryKey(),
  name: text('name').notNull().unique(),
  slug: text('slug').notNull().unique(),
  description: text('description').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 4. projects
export const projects = pgTable(
  'projects',
  {
    id: serial('id').primaryKey(),
    authorId: integer('author_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    categoryId: integer('category_id')
      .references(() => projectCategories.id, { onDelete: 'restrict' })
      .notNull(),
    title: text('title').notNull(),
    shortDescription: text('short_description').notNull(),
    detailedDescription: text('detailed_description').notNull().default(''),
    problemStatement: text('problem_statement').notNull().default(''),
    proposedSolution: text('proposed_solution').notNull().default(''),
    mainFeatures: text('main_features').notNull().default(''),
    realWorldUseCases: text('real_world_use_cases').notNull().default(''),
    targetAudience: text('target_audience').notNull().default(''),
    futureImprovements: text('future_improvements').notNull().default(''),
    howItWorks: text('how_it_works').notNull().default(''),
    installationInstructions: text('installation_instructions').notNull().default(''),
    setupRequirements: text('setup_requirements').notNull().default(''),
    usageSteps: text('usage_steps').notNull().default(''),
    programmingLanguages: text('programming_languages').notNull().default(''),
    frameworks: text('frameworks').notNull().default(''),
    libraries: text('libraries').notNull().default(''),
    tools: text('tools').notNull().default(''),
    hardwareComponents: text('hardware_components').notNull().default(''),
    softwareRequirements: text('software_requirements').notNull().default(''),
    githubUrl: text('github_url').notNull().default(''),
    deployedUrl: text('deployed_url').notNull().default(''),
    documentationUrl: text('documentation_url').notNull().default(''),
    demoVideoUrl: text('demo_video_url').notNull().default(''),
    screenshots: jsonb('screenshots').$type<string[]>().notNull().default([]),
    projectType: text('project_type').notNull().default('individual'), // 'individual' | 'team'
    teamMemberCount: integer('team_member_count').notNull().default(1),
    teamLeaderName: text('team_leader_name').notNull().default(''),
    teamLeaderRollNumber: text('team_leader_roll_number').notNull().default(''),
    teamLeaderDepartment: text('team_leader_department').notNull().default(''),
    status: text('status').notNull().default('published'), // 'draft' | 'published' | 'removed' | 'flagged'
    isFeatured: boolean('is_featured').notNull().default(false),
    likesCount: integer('likes_count').notNull().default(0),
    publishedAt: timestamp('published_at'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    index('idx_projects_author').on(table.authorId),
    index('idx_projects_category').on(table.categoryId),
    index('idx_projects_status').on(table.status),
    index('idx_projects_likes_pub').on(table.likesCount, table.publishedAt),
    index('idx_projects_type').on(table.projectType),
  ]
);

// 5. technologies
export const technologies = pgTable('technologies', {
  id: serial('id').primaryKey(),
  name: text('name').notNull().unique(),
  slug: text('slug').notNull().unique(),
});

// 6. project_technologies
export const projectTechnologies = pgTable(
  'project_technologies',
  {
    id: serial('id').primaryKey(),
    projectId: integer('project_id')
      .references(() => projects.id, { onDelete: 'cascade' })
      .notNull(),
    technologyId: integer('technology_id')
      .references(() => technologies.id, { onDelete: 'cascade' })
      .notNull(),
  },
  (table) => [
    uniqueIndex('uq_project_technology').on(table.projectId, table.technologyId),
  ]
);

// 7. project_team_members
export const projectTeamMembers = pgTable(
  'project_team_members',
  {
    id: serial('id').primaryKey(),
    projectId: integer('project_id')
      .references(() => projects.id, { onDelete: 'cascade' })
      .notNull(),
    memberUserId: integer('member_user_id').references(() => users.id, {
      onDelete: 'set null',
    }),
    name: text('name').notNull(),
    rollNumber: text('roll_number').notNull().default(''),
    department: text('department').notNull().default(''),
    email: text('email').notNull().default(''),
    role: text('role').notNull().default('member'), // 'leader' | 'member'
  },
  (table) => [
    index('idx_team_members_project').on(table.projectId),
    index('idx_team_members_user').on(table.memberUserId),
  ]
);

// 8. project_likes
export const projectLikes = pgTable(
  'project_likes',
  {
    id: serial('id').primaryKey(),
    projectId: integer('project_id')
      .references(() => projects.id, { onDelete: 'cascade' })
      .notNull(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('uq_project_like_user').on(table.projectId, table.userId),
  ]
);

// 9. project_recommendations (STRICTLY PRIVATE to project owner + admin)
export const projectRecommendations = pgTable(
  'project_recommendations',
  {
    id: serial('id').primaryKey(),
    projectId: integer('project_id')
      .references(() => projects.id, { onDelete: 'cascade' })
      .notNull(),
    senderId: integer('sender_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    remark: text('remark').notNull(),
    isReported: boolean('is_reported').notNull().default(false),
    reportReason: text('report_reason').notNull().default(''),
    status: text('status').notNull().default('active'), // 'active' | 'hidden'
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    index('idx_recommendations_project').on(table.projectId),
    index('idx_recommendations_sender').on(table.senderId),
  ]
);

// 10. saved_projects
export const savedProjects = pgTable(
  'saved_projects',
  {
    id: serial('id').primaryKey(),
    projectId: integer('project_id')
      .references(() => projects.id, { onDelete: 'cascade' })
      .notNull(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('uq_saved_project_user').on(table.projectId, table.userId),
  ]
);

// 11. notifications
export const notifications = pgTable(
  'notifications',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    type: text('type').notNull(), // 'like' | 'recommendation' | 'report' | 'moderation' | 'account_status' | 'announcement'
    title: text('title').notNull(),
    message: text('message').notNull(),
    relatedProjectId: integer('related_project_id').references(() => projects.id, {
      onDelete: 'set null',
    }),
    isRead: boolean('is_read').notNull().default(false),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    index('idx_notifications_user').on(table.userId, table.isRead),
  ]
);

// 12. project_reports
export const projectReports = pgTable(
  'project_reports',
  {
    id: serial('id').primaryKey(),
    projectId: integer('project_id')
      .references(() => projects.id, { onDelete: 'cascade' })
      .notNull(),
    reporterId: integer('reporter_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    reason: text('reason').notNull(),
    details: text('details').notNull().default(''),
    status: text('status').notNull().default('pending'), // 'pending' | 'reviewed' | 'resolved' | 'dismissed'
    adminNote: text('admin_note').notNull().default(''),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    resolvedAt: timestamp('resolved_at'),
  },
  (table) => [
    index('idx_reports_status').on(table.status),
    index('idx_reports_project').on(table.projectId),
  ]
);

// 13. admin_users
export const adminUsers = pgTable('admin_users', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull()
    .unique(),
  permissionLevel: text('permission_level').notNull().default('moderator'), // 'super_admin' | 'moderator'
  grantedBy: integer('granted_by').references(() => users.id, {
    onDelete: 'set null',
  }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 14. activity_logs
export const activityLogs = pgTable(
  'activity_logs',
  {
    id: serial('id').primaryKey(),
    actorId: integer('actor_id').references(() => users.id, {
      onDelete: 'set null',
    }),
    action: text('action').notNull(),
    targetType: text('target_type').notNull(),
    targetId: text('target_id').notNull().default(''),
    metadata: jsonb('metadata').$type<Record<string, unknown>>().notNull().default({}),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('idx_activity_logs_created').on(table.createdAt)]
);

// 15. support_requests (Password recovery & user complaints)
export const supportRequests = pgTable(
  'support_requests',
  {
    id: serial('id').primaryKey(),
    email: text('email').notNull(),
    userId: integer('user_id').references(() => users.id, {
      onDelete: 'set null',
    }),
    type: text('type').notNull().default('password_recovery'), // 'password_recovery' | 'complaint' | 'contact'
    subject: text('subject').notNull(),
    message: text('message').notNull(),
    status: text('status').notNull().default('open'), // 'open' | 'in_progress' | 'resolved'
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('idx_support_status').on(table.status)]
);

// 16. user_sessions (Secure server-side sessions)
export const userSessions = pgTable(
  'user_sessions',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    tokenHash: text('token_hash').notNull().unique(),
    expiresAt: timestamp('expires_at').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('idx_sessions_user').on(table.userId)]
);

// Relations
export const usersRelations = relations(users, ({ one, many }) => ({
  profile: one(userProfiles, {
    fields: [users.id],
    references: [userProfiles.userId],
  }),
  projects: many(projects),
  likes: many(projectLikes),
  savedProjects: many(savedProjects),
  notifications: many(notifications),
  adminRecord: one(adminUsers, {
    fields: [users.id],
    references: [adminUsers.userId],
  }),
}));

export const userProfilesRelations = relations(userProfiles, ({ one }) => ({
  user: one(users, {
    fields: [userProfiles.userId],
    references: [users.id],
  }),
}));

export const projectCategoriesRelations = relations(
  projectCategories,
  ({ many }) => ({
    projects: many(projects),
  })
);

export const projectsRelations = relations(projects, ({ one, many }) => ({
  author: one(users, {
    fields: [projects.authorId],
    references: [users.id],
  }),
  category: one(projectCategories, {
    fields: [projects.categoryId],
    references: [projectCategories.id],
  }),
  projectTechnologies: many(projectTechnologies),
  teamMembers: many(projectTeamMembers),
  likes: many(projectLikes),
  recommendations: many(projectRecommendations),
  reports: many(projectReports),
}));

export const projectTechnologiesRelations = relations(
  projectTechnologies,
  ({ one }) => ({
    project: one(projects, {
      fields: [projectTechnologies.projectId],
      references: [projects.id],
    }),
    technology: one(technologies, {
      fields: [projectTechnologies.technologyId],
      references: [technologies.id],
    }),
  })
);

export const projectTeamMembersRelations = relations(
  projectTeamMembers,
  ({ one }) => ({
    project: one(projects, {
      fields: [projectTeamMembers.projectId],
      references: [projects.id],
    }),
    memberUser: one(users, {
      fields: [projectTeamMembers.memberUserId],
      references: [users.id],
    }),
  })
);
