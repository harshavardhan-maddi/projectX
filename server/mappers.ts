import type {
  User,
  Project,
  Recommendation,
  Notification,
  ProjectReport,
  ActivityLog,
} from '../src/types/index.js';
import { parseJson, type Row } from './db.js';
import { defaultInnovatorAvatar, isInnovatorAvatar } from '../src/types/avatars.js';

const iso = (d: unknown) => (d ? new Date(d as string).toISOString() : undefined);
const opt = <T>(v: T | null | undefined) => (v === null ? undefined : v);

/**
 * Admin, college and department accounts always show the logo of their login
 * type (files in public/avatars). Innovators show the cartoon avatar they picked,
 * or a stable default from the same set (older photo links are not shown).
 */
export const ROLE_AVATARS: Record<string, string> = {
  admin: '/avatars/admin.svg',
  college: '/avatars/college.svg',
  department: '/avatars/department.svg',
};

export const avatarFor = (role: string, avatarUrl: unknown, userId: string): string =>
  ROLE_AVATARS[role] ?? (isInnovatorAvatar(avatarUrl) ? avatarUrl : defaultInnovatorAvatar(String(userId)));

/** Full user record — only ever sent to the user themselves or to admins. */
export function toUser(r: Row): User {
  return {
    id: r.id,
    loginId: opt(r.login_id),
    name: r.name,
    email: r.email ?? '',
    collegeId: opt(r.college_id),
    departmentId: opt(r.department_id),
    college: r.college ?? '',
    rollNumber: r.roll_number ?? '',
    department: r.department,
    mobile: opt(r.mobile),
    bio: opt(r.bio),
    avatarUrl: avatarFor(r.role, r.avatar_url, r.id),
    role: r.role,
    status: r.status,
    linkedinUrl: opt(r.linkedin_url),
    githubUrl: opt(r.github_url),
    portfolioUrl: opt(r.portfolio_url),
    privacySettings: {
      showEmail: Boolean(r.show_email),
      showMobile: Boolean(r.show_mobile),
      showRollNumber: Boolean(r.show_roll_number),
    },
    createdAt: iso(r.created_at)!,
    updatedAt: iso(r.updated_at),
  };
}

/** Public profile — hides whatever the user chose to keep private. */
export function toPublicUser(r: Row): User {
  const u = toUser(r);
  return {
    ...u,
    email: u.privacySettings.showEmail ? u.email : '',
    mobile: u.privacySettings.showMobile ? u.mobile : undefined,
    rollNumber: u.privacySettings.showRollNumber ? u.rollNumber : '',
    loginId: undefined, // sign-in IDs are never public
  };
}

/**
 * Expects the project row joined with publisher columns (see PROJECT_SELECT).
 * Recommendation counts are private to the owner and admins.
 */
export function toProject(r: Row, viewer?: { id: string; role: string }): Project {
  const canSeePrivate = viewer && (viewer.role === 'admin' || viewer.id === r.publisher_id);
  return {
    id: r.id,
    title: r.title,
    shortDescription: r.short_description,
    detailedDescription: r.detailed_description,
    category: r.category,
    technologies: parseJson<string[]>(r.technologies, []),
    programmingLanguages: parseJson<string[] | undefined>(r.programming_languages, undefined),
    frameworks: parseJson<string[] | undefined>(r.frameworks, undefined),
    libraries: parseJson<string[] | undefined>(r.libraries, undefined),
    tools: parseJson<string[] | undefined>(r.tools, undefined),
    hardwareComponents: parseJson<string[] | undefined>(r.hardware_components, undefined),
    problemStatement: r.problem_statement,
    proposedSolution: r.proposed_solution,
    features: parseJson<string[]>(r.features, []),
    realWorldUseCases: parseJson<string[]>(r.real_world_use_cases, []),
    targetAudience: r.target_audience,
    futureImprovements: opt(r.future_improvements),
    howItWorks: r.how_it_works,
    installationInstructions: opt(r.installation_instructions),
    setupRequirements: opt(r.setup_requirements),
    stepByStepUsage: parseJson<string[] | undefined>(r.step_by_step_usage, undefined),
    githubUrl: opt(r.github_url),
    liveUrl: opt(r.live_url),
    documentationUrl: opt(r.documentation_url),
    demoVideoUrl: opt(r.demo_video_url),
    screenshots: parseJson<string[]>(r.screenshots, []),
    isTeamProject: Boolean(r.is_team_project),
    publisherId: r.publisher_id,
    publisherName: r.publisher_name,
    publisherCollege: r.publisher_college,
    publisherDepartment: r.publisher_department,
    publisherAvatar: avatarFor('student', r.publisher_avatar, r.publisher_id),
    teamMembers: parseJson(r.team_members, undefined),
    status: r.status,
    featured: Boolean(r.featured),
    likesCount: Number(r.likes_count) || 0,
    commentsCount: Number(r.comments_count) || 0,
    recommendationsCount: canSeePrivate ? Number(r.recommendations_count) || 0 : undefined,
    // Visitors: each person counted once (project_visits)
    viewsCount: Number(r.visitors_count) || 0,
    createdAt: iso(r.created_at)!,
    updatedAt: iso(r.updated_at),
  };
}

export const PROJECT_SELECT = `
  SELECT p.*,
         u.name        AS publisher_name,
         u.college     AS publisher_college,
         u.department  AS publisher_department,
         u.avatar_url  AS publisher_avatar,
         u.college_id    AS publisher_college_id,
         u.department_id AS publisher_department_id,
         (SELECT COUNT(*) FROM likes l WHERE l.project_id = p.id)            AS likes_count,
         (SELECT COUNT(*) FROM project_visits pv WHERE pv.project_id = p.id) AS visitors_count,
         (SELECT COUNT(*) FROM recommendations r WHERE r.project_id = p.id)  AS recommendations_count,
         (SELECT COUNT(*) FROM comments c WHERE c.project_id = p.id)         AS comments_count
  FROM projects p
  JOIN users u ON u.id = p.publisher_id
`;

export const RECOMMENDATION_SELECT = `
  SELECT r.*, p.title AS project_title, p.publisher_id AS project_owner_id,
         s.name AS sender_name, s.college AS sender_college,
         s.department AS sender_department, s.avatar_url AS sender_avatar
  FROM recommendations r
  JOIN projects p ON p.id = r.project_id
  JOIN users s ON s.id = r.sender_id
`;

export function toRecommendation(r: Row): Recommendation {
  return {
    id: r.id,
    projectId: r.project_id,
    projectTitle: r.project_title,
    projectOwnerId: r.project_owner_id,
    senderId: r.sender_id,
    senderName: r.sender_name,
    senderCollege: r.sender_college,
    senderDepartment: r.sender_department,
    senderAvatar: avatarFor('student', r.sender_avatar, r.sender_id),
    subject: r.subject,
    content: r.content,
    category: r.category,
    read: Boolean(r.is_read),
    createdAt: iso(r.created_at)!,
  };
}

export function toNotification(r: Row): Notification {
  return {
    id: r.id,
    userId: r.user_id,
    title: r.title,
    message: r.message,
    type: r.type,
    link: opt(r.link),
    read: Boolean(r.is_read),
    createdAt: iso(r.created_at)!,
  };
}

export const REPORT_SELECT = `
  SELECT rp.*, p.title AS project_title, u.name AS reporter_name
  FROM reports rp
  JOIN projects p ON p.id = rp.project_id
  JOIN users u ON u.id = rp.reporter_id
`;

export function toReport(r: Row): ProjectReport {
  return {
    id: r.id,
    projectId: r.project_id,
    projectTitle: r.project_title,
    reporterId: r.reporter_id,
    reporterName: r.reporter_name,
    reason: r.reason,
    details: r.details,
    status: r.status,
    createdAt: iso(r.created_at)!,
  };
}

export function toActivityLog(r: Row): ActivityLog {
  return {
    id: r.id,
    userId: r.user_id ?? '',
    userName: r.user_name,
    action: r.action,
    details: r.details ?? '',
    timestamp: iso(r.created_at)!,
    ipAddress: opt(r.ip_address),
  };
}
