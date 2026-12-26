import type {
  User,
  Project,
  ProjectCategory,
  Recommendation,
  Notification,
  ProjectReport,
  ActivityLog,
  UserPrivacySettings,
  College,
  Department,
  ProjectInput,
  Advertisement,
  ConnectionStatus,
  ConnectionsOverview,
  ProjectComment,
  UserSummary,
  ChatConversation,
  ChatMessage,
  ChatThread,
  LivePulse,
  OversightConversation,
} from '../types';

export interface SarvaReply {
  reply: string;
  /** Buttons that send a ready-made message */
  choices?: { label: string; message: string }[];
  /** Changes waiting for the admin's Confirm */
  pending?: { actions: { summary: string; danger: boolean }[] };
  changed?: boolean;
}

export class ApiError extends Error {
  constructor(message: string, public status: number, public data?: Record<string, unknown> | null) {
    super(message);
  }
}

async function request<T>(method: string, url: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    // Not /api: Hostinger's edge intercepts /api/* (see server/index.ts)
    res = await fetch(`/px-api${url}`, {
      method,
      credentials: 'same-origin',
      headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError('Cannot reach the server. Check your internet connection and try again.', 0);
  }
  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(data?.error || `Request failed (${res.status})`, res.status, data);
  return data as T;
}

const get = <T>(url: string) => request<T>('GET', url);
const post = <T>(url: string, body: unknown = {}) => request<T>('POST', url, body);
const put = <T>(url: string, body: unknown) => request<T>('PUT', url, body);
const patch = <T>(url: string, body: unknown = {}) => request<T>('PATCH', url, body);
const del = <T>(url: string) => request<T>('DELETE', url);

/** What the publish form sends: the innovation's fields, published or saved as a draft */
export type NewProject = ProjectInput & { status: 'published' | 'draft' };

export interface SignupData {
  name: string;
  email: string;
  collegeId: string;
  departmentId: string;
  rollNumber: string;
  mobile?: string;
  /** GitHub profile (required) */
  githubUrl: string;
  linkedinUrl?: string;
  password: string;
  /** Ticked "I agree to the Privacy Policy" */
  acceptedPrivacy: boolean;
}

export interface InstitutionOverview {
  college: { id: string; name: string } | null;
  department: { id: string; name: string } | null;
  innovators: User[];
  projects: Project[];
}

type Credentials = { name: string; loginId: string; password: string };

/** What the admin's ad form sends */
export type AdInput = Omit<Advertisement, 'id' | 'clicks' | 'createdAt'>;

export const api = {
  colleges: {
    /** Colleges and departments created by the admin (for the signup form) */
    list: () => get<College[]>('/colleges'),
  },

  institution: {
    overview: () => get<InstitutionOverview>('/institution/overview'),
    /** College logins: the departments of their own college */
    departments: () => get<Department[]>('/institution/departments'),
    addDepartment: (data: Credentials) => post<Department[]>('/institution/departments', data),
    removeDepartment: (id: string) => del<Department[]>(`/institution/departments/${encodeURIComponent(id)}`),
  },

  auth: {
    me: () => get<{ user: User | null }>('/auth/me'),
    /** identifier: an innovator's email, or the login ID of an admin / college / department account */
    login: (identifier: string, password: string, deviceModel?: string) =>
      post<{ user: User }>('/auth/login', { identifier, password, deviceModel }),
    signup: (data: SignupData) => post<{ user: User }>('/auth/signup', data),
    logout: () => post<{ ok: true }>('/auth/logout'),
    deleteAccount: (password: string) => post<{ ok: true }>('/auth/me/delete', { password }),
    changePassword: (currentPassword: string, newPassword: string) =>
      put<{ ok: true }>('/auth/me/password', { currentPassword, newPassword }),
    forgotPassword: (email: string) => post<{ message: string }>('/auth/forgot-password', { email }),
    updateProfile: (updates: Partial<User>) => patch<{ user: User }>('/auth/me', updates),
    updatePrivacy: (settings: UserPrivacySettings) => put<{ user: User }>('/auth/me/privacy', settings),
  },

  projects: {
    list: () => get<Project[]>('/projects'),
    create: (project: NewProject) => post<Project>('/projects', project),
    update: (id: string, changes: Partial<ProjectInput> & { status?: 'published' | 'draft' }) =>
      put<Project>(`/projects/${encodeURIComponent(id)}`, changes),
    remove: (id: string) => del<{ ok: true }>(`/projects/${encodeURIComponent(id)}`),
    /** Records my visit; counted only the first time (and never for the owner or team) */
    view: (id: string) => post<{ counted: boolean; visitors?: number }>(`/projects/${encodeURIComponent(id)}/view`),
    like: (id: string) => post<{ liked: boolean; totalLikes: number }>(`/projects/${encodeURIComponent(id)}/like`),
    save: (id: string) => post<{ saved: boolean }>(`/projects/${encodeURIComponent(id)}/save`),
    recommend: (id: string, rec: { subject: string; content: string; category: Recommendation['category'] }) =>
      post<Recommendation>(`/projects/${encodeURIComponent(id)}/recommendations`, rec),
    report: (id: string, report: { reason: string; details: string }) =>
      post<ProjectReport>(`/projects/${encodeURIComponent(id)}/reports`, report),
    comments: (id: string) => get<ProjectComment[]>(`/projects/${encodeURIComponent(id)}/comments`),
    addComment: (id: string, body: string) =>
      post<ProjectComment>(`/projects/${encodeURIComponent(id)}/comments`, { body }),
    removeComment: (id: string, commentId: string) =>
      del<{ ok: true }>(`/projects/${encodeURIComponent(id)}/comments/${encodeURIComponent(commentId)}`),
    /** Send an innovation to chosen connections (it arrives in their chat) */
    sendTo: (id: string, userIds: string[], note: string) =>
      post<{ sentTo: number }>(`/projects/${encodeURIComponent(id)}/send`, { userIds, note }),
  },

  messages: {
    conversations: () => get<ChatConversation[]>('/messages'),
    /** One conversation; with `after`, only messages newer than that seq */
    thread: (userId: string, after?: number) =>
      get<ChatThread>(`/messages/${encodeURIComponent(userId)}${after !== undefined ? `?after=${after}` : ''}`),
    send: (userId: string, body: string) => post<ChatMessage>(`/messages/${encodeURIComponent(userId)}`, { body }),
    /** Erases one of my messages for both of us */
    remove: (userId: string, messageId: string) =>
      del<{ ok: true }>(`/messages/${encodeURIComponent(userId)}/messages/${encodeURIComponent(messageId)}`),
    /** Erases the whole chat for both of us */
    removeChat: (userId: string) => del<{ deleted: number }>(`/messages/${encodeURIComponent(userId)}`),
  },

  /** Sarva, the rule-based assistant (innovators: public info; admin: also makes changes after confirmation) */
  sarva: {
    status: () => get<{ available: boolean; role: 'student' | 'admin' | null }>('/sarva/status'),
    send: (body: { message?: string; approve?: boolean }) =>
      post<SarvaReply>('/sarva', body),
  },

  /** Small summary polled every few seconds so pages update without a refresh */
  live: () => get<LivePulse>('/live'),
  /** Notifications on this device */
  push: {
    key: () => get<{ publicKey: string }>('/push/key'),
    subscribe: (subscription: PushSubscriptionJSON, test = false) => post<{ ok: true }>('/push/subscribe', { subscription, test }),
    unsubscribe: (endpoint: string) => post<{ ok: true }>('/push/unsubscribe', { endpoint }),
  },

  /** College, department and admin logins: read-only view of chats in their scope */
  oversight: {
    chats: () => get<OversightConversation[]>('/oversight/chats'),
    chat: (a: string, b: string, after?: number) =>
      get<{ messages: ChatMessage[] }>(
        `/oversight/chats/${encodeURIComponent(a)}/${encodeURIComponent(b)}${after !== undefined ? `?after=${after}` : ''}`,
      ),
  },

  connections: {
    overview: () => get<ConnectionsOverview>('/connections'),
    suggestions: () => get<UserSummary[]>('/connections/suggestions'),
    /** Innovators by full email address or by name (for adding team mates) */
    search: (q: string) => get<UserSummary[]>(`/connections/search?q=${encodeURIComponent(q)}`),
    feed: () => get<Project[]>('/connections/feed'),
    status: (userId: string) =>
      get<{ status: ConnectionStatus; connectionCount: number }>(`/connections/status/${encodeURIComponent(userId)}`),
    request: (userId: string) => post<{ status: ConnectionStatus }>(`/connections/${encodeURIComponent(userId)}`),
    accept: (userId: string) => post<{ status: ConnectionStatus }>(`/connections/${encodeURIComponent(userId)}/accept`),
    /** Decline a request, cancel mine, or remove a connection */
    remove: (userId: string) => del<{ status: ConnectionStatus }>(`/connections/${encodeURIComponent(userId)}`),
  },

  me: {
    likes: () => get<string[]>('/me/likes'),
    saved: () => get<string[]>('/me/saved'),
    recommendations: () => get<Recommendation[]>('/me/recommendations'),
    markRecommendationRead: (id: string) => patch<{ ok: true }>(`/recommendations/${encodeURIComponent(id)}/read`),
  },

  notifications: {
    list: () => get<Notification[]>('/notifications'),
    markRead: (id: string) => patch<{ ok: true }>(`/notifications/${encodeURIComponent(id)}/read`),
    markAllRead: () => post<{ ok: true }>('/notifications/read-all'),
  },

  users: {
    get: (id: string) => get<User>(`/users/${encodeURIComponent(id)}`),
  },

  ads: {
    /** Active ads for a page area */
    list: (placement: 'explore' | 'dashboard') => get<Advertisement[]>(`/ads?placement=${placement}`),
    click: (id: string) => post<{ ok: true }>(`/ads/${encodeURIComponent(id)}/click`),
  },

  categories: {
    list: () => get<ProjectCategory[]>('/categories'),
    add: (name: string) => post<{ ok: true }>('/categories', { name }),
    remove: (name: string) => del<{ ok: true }>(`/categories/${encodeURIComponent(name)}`),
  },

  admin: {
    users: () => get<User[]>('/admin/users'),
    setUserStatus: (id: string, status: 'active' | 'suspended') =>
      patch<{ ok: true }>(`/admin/users/${encodeURIComponent(id)}/status`, { status }),
    updateProject: (id: string, changes: { featured?: boolean; status?: Project['status'] }) =>
      patch<Project>(`/admin/projects/${encodeURIComponent(id)}`, changes),
    reports: () => get<ProjectReport[]>('/admin/reports'),
    setReportStatus: (id: string, status: ProjectReport['status']) =>
      patch<{ ok: true }>(`/admin/reports/${encodeURIComponent(id)}`, { status }),
    logs: () => get<ActivityLog[]>('/admin/logs'),
    stats: () => get<{ totalRecommendations: number }>('/admin/stats'),
    resetPassword: (id: string, password: string) =>
      put<{ ok: true }>(`/admin/users/${encodeURIComponent(id)}/password`, { password }),
    colleges: () => get<College[]>('/admin/colleges'),
    addCollege: (data: Credentials) => post<College[]>('/admin/colleges', data),
    removeCollege: (id: string) => del<College[]>(`/admin/colleges/${encodeURIComponent(id)}`),
    addDepartment: (collegeId: string, data: Credentials) =>
      post<College[]>(`/admin/colleges/${encodeURIComponent(collegeId)}/departments`, data),
    removeDepartment: (id: string) => del<College[]>(`/admin/departments/${encodeURIComponent(id)}`),
    ads: () => get<Advertisement[]>('/admin/ads'),
    addAd: (ad: AdInput) => post<Advertisement[]>('/admin/ads', ad),
    updateAd: (id: string, ad: AdInput) => put<Advertisement[]>(`/admin/ads/${encodeURIComponent(id)}`, ad),
    setAdActive: (id: string, isActive: boolean) =>
      patch<Advertisement[]>(`/admin/ads/${encodeURIComponent(id)}/active`, { isActive }),
    removeAd: (id: string) => del<Advertisement[]>(`/admin/ads/${encodeURIComponent(id)}`),
  },
};
