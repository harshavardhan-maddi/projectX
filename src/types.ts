export interface UserProfileData {
  fullName: string;
  collegeName: string;
  rollNumber: string | null;
  department: string;
  mobileNumber: string;
  avatarUrl: string;
  bio: string;
  linkedinUrl: string;
  githubUrl: string;
  portfolioUrl: string;
  showEmail: boolean;
  showMobile: boolean;
  showRollNumber: boolean;
}

export interface AuthUser {
  id: number;
  uid: string;
  email: string;
  role: 'student' | 'admin';
  status: 'active' | 'suspended';
  emailVerified: boolean;
  authProvider: string;
  profile: UserProfileData;
}

export interface ProjectCategory {
  id: number;
  name: string;
  slug: string;
  description: string;
}

export interface PublicProjectCard {
  id: number;
  title: string;
  shortDescription: string;
  category: {
    id: number;
    name: string;
    slug: string;
  };
  technologies: string[];
  publisher: {
    id: number;
    fullName: string;
    collegeName: string;
    department: string;
    avatarUrl: string;
  };
  projectType: 'individual' | 'team';
  teamMemberCount: number;
  likesCount: number;
  isFeatured: boolean;
  status: string;
  publishedAt: string | null;
  createdAt: string;
  isLikedByMe: boolean;
  isSavedByMe: boolean;
}

export interface TeamMember {
  id?: number;
  memberUserId?: number | null;
  name: string;
  rollNumber: string;
  department: string;
  email: string;
  role: 'leader' | 'member';
}

export interface PrivateRecommendation {
  id: number;
  remark: string;
  senderName: string;
  senderCollege: string;
  isReported: boolean;
  createdAt: string;
}

export interface ProjectDetail {
  id: number;
  authorId: number;
  categoryId: number;
  title: string;
  shortDescription: string;
  detailedDescription: string;
  problemStatement: string;
  proposedSolution: string;
  mainFeatures: string;
  realWorldUseCases: string;
  targetAudience: string;
  futureImprovements: string;
  howItWorks: string;
  installationInstructions: string;
  setupRequirements: string;
  usageSteps: string;
  programmingLanguages: string;
  frameworks: string;
  libraries: string;
  tools: string;
  hardwareComponents: string;
  softwareRequirements: string;
  githubUrl: string;
  deployedUrl: string;
  documentationUrl: string;
  demoVideoUrl: string;
  screenshots: string[];
  projectType: 'individual' | 'team';
  teamMemberCount: number;
  teamLeaderName: string;
  teamLeaderRollNumber: string;
  teamLeaderDepartment: string;
  status: string;
  isFeatured: boolean;
  likesCount: number;
  publishedAt: string | null;
  createdAt: string;
  category: {
    id: number;
    name: string;
    slug: string;
  };
  technologies: string[];
  teamMembers: TeamMember[];
  isLikedByMe: boolean;
  isSavedByMe: boolean;
  isOwner: boolean;
  publisher: {
    id: number;
    fullName: string;
    collegeName: string;
    department: string;
    avatarUrl: string;
    bio: string;
    linkedinUrl: string;
    githubUrl: string;
    portfolioUrl: string;
    email: string | null;
    mobileNumber: string | null;
    rollNumber: string | null;
  };
  recommendations: PrivateRecommendation[];
}

export interface NotificationItem {
  id: number;
  userId: number;
  type: string;
  title: string;
  message: string;
  relatedProjectId: number | null;
  isRead: boolean;
  createdAt: string;
}
