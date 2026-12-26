export type Role = 'visitor' | 'student' | 'department' | 'college' | 'admin';

/** Roles that sign in with an admin-issued login ID rather than an email. */
export type StaffRole = 'admin' | 'college' | 'department';

export interface Department {
  id: string;
  collegeId: string;
  name: string;
  /** Login ID of the department account (admin view only) */
  loginId?: string;
  accountId?: string;
  accountStatus?: 'active' | 'suspended';
  innovatorCount?: number;
}

export interface College {
  id: string;
  name: string;
  departments: Department[];
  /** Login ID of the college account (admin view only) */
  loginId?: string;
  accountId?: string;
  accountStatus?: 'active' | 'suspended';
  innovatorCount?: number;
}

export type ProjectCategory = 'Hardware' | 'Software' | 'Internet of Things (IoT)' | 'Hardware + Software' | string;

export interface UserPrivacySettings {
  showEmail: boolean;
  showMobile: boolean;
  showRollNumber: boolean;
}

export interface User {
  id: string;
  /** Admin, college and department accounts sign in with this ID */
  loginId?: string;
  name: string;
  /** Empty for admin / college / department accounts */
  email: string;
  collegeId?: string;
  departmentId?: string;
  college: string;
  rollNumber: string;
  department: string;
  mobile?: string;
  bio?: string;
  avatarUrl?: string;
  role: Role;
  status: 'active' | 'suspended';
  linkedinUrl?: string;
  githubUrl?: string;
  portfolioUrl?: string;
  privacySettings: UserPrivacySettings;
  createdAt: string;
  updatedAt?: string;
}

export interface TeamMember {
  id?: string;
  name: string;
  rollNumber: string;
  department: string;
  email?: string;
  college?: string;
  avatarUrl?: string;
  isLeader?: boolean;
  userId?: string; // If registered on platform
}

/**
 * Everything an innovator fills in when publishing or editing an innovation.
 * description is stored as the project's short (card) and detailed description.
 */
export interface ProjectInput {
  title: string;
  category: ProjectCategory;
  description: string;
  problemStatement: string;
  proposedSolution: string;
  githubUrl?: string;
  /** The deployed / live address */
  liveUrl?: string;
  tools: string[];
  technologies: string[];
  /** Published by a team (the publisher leads it) or by one innovator */
  isTeamProject?: boolean;
  /** The team mates, not counting the publisher */
  teamMembers?: UserSummary[];
}

export interface Project {
  id: string;
  title: string;
  shortDescription: string;
  detailedDescription: string;
  category: ProjectCategory;
  technologies: string[];
  programmingLanguages?: string[];
  frameworks?: string[];
  libraries?: string[];
  tools?: string[];
  hardwareComponents?: string[];
  
  // Innovation details
  problemStatement: string;
  proposedSolution: string;
  features: string[];
  realWorldUseCases: string[];
  targetAudience: string;
  futureImprovements?: string;

  // Usage instructions
  howItWorks: string;
  installationInstructions?: string;
  setupRequirements?: string;
  stepByStepUsage?: string[];

  // Resources
  githubUrl?: string;
  liveUrl?: string;
  documentationUrl?: string;
  demoVideoUrl?: string;
  screenshots: string[];

  // Team
  isTeamProject: boolean;
  publisherId: string;
  publisherName: string;
  publisherCollege: string;
  publisherDepartment: string;
  publisherAvatar?: string;
  teamMembers?: TeamMember[];

  // Stats & Status
  status: 'published' | 'draft' | 'under_review' | 'rejected';
  featured?: boolean;
  likesCount: number;
  commentsCount?: number;
  recommendationsCount?: number; // Only visible to owner / admin
  viewsCount?: number;
  createdAt: string;
  updatedAt?: string;
}

export interface Like {
  id: string;
  projectId: string;
  userId: string;
  createdAt: string;
}

export interface Recommendation {
  id: string;
  projectId: string;
  projectTitle: string;
  projectOwnerId: string;
  senderId: string;
  senderName: string;
  senderCollege: string;
  senderDepartment: string;
  senderAvatar?: string;
  subject: string;
  content: string;
  category: 'Improvement' | 'Collaboration' | 'Appreciation' | 'Bug / Issue' | 'Other';
  read: boolean;
  createdAt: string;
}

export interface SavedProject {
  id: string;
  userId: string;
  projectId: string;
  createdAt: string;
}

export interface Notification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: 'like' | 'recommendation' | 'moderation' | 'announcement' | 'system' | 'comment' | 'connection' | 'share' | 'visit' | 'login';
  link?: string;
  read: boolean;
  createdAt: string;
}

export interface ProjectReport {
  id: string;
  projectId: string;
  projectTitle: string;
  reporterId: string;
  reporterName: string;
  reason: string;
  details: string;
  status: 'pending' | 'reviewed' | 'dismissed' | 'resolved';
  createdAt: string;
}

export interface ActivityLog {
  id: string;
  userId: string;
  userName: string;
  action: string;
  details: string;
  timestamp: string;
  ipAddress?: string;
}

export interface FilterOptions {
  searchQuery: string;
  category: string;
  college: string;
  department: string;
  technology: string;
  projectType: 'all' | 'individual' | 'team';
  sortBy: 'newest' | 'oldest' | 'most_liked' | 'most_popular';
}

export type AdType = 'image' | 'text' | 'card' | 'video';
export type AdPlacement = 'explore' | 'dashboard' | 'both';
export type AdTheme = 'red' | 'blue' | 'green' | 'amber' | 'purple' | 'dark';

/** An advertisement shown at the bottom of the Explore page and dashboards. */
export interface Advertisement {
  id: string;
  type: AdType;
  title: string;
  body?: string;
  imageUrl?: string;
  videoUrl?: string;
  /** A page of this site ("/publish") or a full https:// address */
  linkUrl: string;
  buttonLabel?: string;
  theme: AdTheme;
  placement: AdPlacement;
  /** How long it stays before the next ad (the first 2 seconds blink) */
  displaySeconds: number;
  // Admin only
  isActive?: boolean;
  startsAt?: string;
  endsAt?: string;
  sortOrder?: number;
  clicks?: number;
  createdAt?: string;
}

/** The public basics of an innovator, for connection lists */
export interface UserSummary {
  id: string;
  name: string;
  college: string;
  department: string;
  avatarUrl?: string;
}

export type ConnectionStatus = 'none' | 'pending_sent' | 'pending_received' | 'connected';

export interface ConnectionsOverview {
  connections: (UserSummary & { since: string })[];
  incoming: (UserSummary & { requestedAt: string })[];
  outgoing: (UserSummary & { requestedAt: string })[];
}

export interface ProjectComment {
  id: string;
  projectId: string;
  body: string;
  createdAt: string;
  author: UserSummary & { role: User['role'] };
  /** The viewer may delete it (its author, the project owner or an admin) */
  canDelete: boolean;
}

/** A chat message between two innovators */
export interface ChatMessage {
  id: string;
  /** Increasing number: the page asks for messages newer than the last one it has */
  seq: number;
  senderId: string;
  recipientId: string;
  body: string;
  createdAt: string;
  readAt?: string;
  /** Set when the message sends an innovation */
  project?: { id: string; title: string; category: string; shortDescription: string };
}

export interface ChatConversation {
  user: UserSummary;
  /** Only connected innovators can send new messages */
  connected: boolean;
  lastMessage?: { body: string; projectTitle?: string; fromMe: boolean; createdAt: string; seq: number };
  unread: number;
}

export interface ChatThread {
  user: UserSummary;
  connected: boolean;
  messages: ChatMessage[];
}

/** One conversation as college, department and admin logins see it (read-only) */
export interface OversightConversation {
  a: UserSummary;
  b: UserSummary;
  messageCount: number;
  lastAt: string;
  lastBody: string;
}

/**
 * A cheap summary the page polls every few seconds. When a value changes, the page
 * fetches the matching data, so new messages and requests appear without a refresh.
 */
export interface LivePulse {
  notifications: { unread: number; sig: string };
  /** Innovators only */
  /** version goes up when messages in my chats were deleted */
  messages?: { unread: number; lastSeq: number; version?: number };
  connections?: { pendingIncoming: number; sig: string };
}
