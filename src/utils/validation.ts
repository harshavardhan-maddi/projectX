export function isValidEmail(email: string): boolean {
  const trimmed = email.trim();
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed);
}

export function isValidHttpUrl(value: string, required = false): boolean {
  const trimmed = value.trim();
  if (!trimmed) {
    return !required;
  }
  try {
    const url = new URL(trimmed);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

export function normalizeSafeUrl(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return '';
  try {
    const url = new URL(trimmed);
    if (url.protocol === 'http:' || url.protocol === 'https:') {
      return url.toString();
    }
    return '';
  } catch {
    return '';
  }
}

export function validatePasswordStrength(password: string): { valid: boolean; reason?: string } {
  if (password.length < 8) {
    return { valid: false, reason: 'Password must be at least 8 characters long.' };
  }
  if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
    return { valid: false, reason: 'Password must include both letters and numbers.' };
  }
  return { valid: true };
}

export function isValidMobileNumber(mobile: string): boolean {
  const digits = mobile.replace(/[\s\-()+]/g, '');
  return /^\d{10,15}$/.test(digits);
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function sanitizeText(input: string, maxLength = 5000): string {
  return input
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLength);
}

export interface PrivacyAwareProfileInput {
  email: string;
  mobileNumber: string;
  rollNumber: string | null;
  showEmail: boolean;
  showMobile: boolean;
  showRollNumber: boolean;
  viewerIsOwnerOrAdmin: boolean;
}

export function applyProfilePrivacy(input: PrivacyAwareProfileInput) {
  return {
    email: input.viewerIsOwnerOrAdmin || input.showEmail ? input.email : null,
    mobileNumber: input.viewerIsOwnerOrAdmin || input.showMobile ? input.mobileNumber : null,
    rollNumber: input.viewerIsOwnerOrAdmin || input.showRollNumber ? input.rollNumber : null,
  };
}

export interface SortableProject {
  id: number;
  likesCount: number;
  publishedAt: string | Date | null;
  isFeatured?: boolean;
}

export function compareProjectsByPopularity(a: SortableProject, b: SortableProject): number {
  if (b.likesCount !== a.likesCount) {
    return b.likesCount - a.likesCount;
  }
  const timeA = a.publishedAt ? new Date(a.publishedAt).getTime() : 0;
  const timeB = b.publishedAt ? new Date(b.publishedAt).getTime() : 0;
  if (timeB !== timeA) {
    return timeB - timeA;
  }
  return b.id - a.id;
}

export type SignupWizardStep = 1 | 2 | 3;

export interface SignupWizardData {
  fullName: string;
  rollNumber: string;
  collegeName: string;
  department: string;
  email: string;
  mobileNumber: string;
  password: string;
  confirmPassword: string;
}

export function validateSignupStep(step: SignupWizardStep, data: SignupWizardData): string | null {
  if (step === 1) {
    if (
      !data.fullName.trim() ||
      !data.rollNumber.trim() ||
      !data.collegeName.trim() ||
      !data.department.trim()
    ) {
      return 'Please complete your full name, roll number, college name, and department.';
    }
    return null;
  }
  if (step === 2) {
    if (!isValidEmail(data.email)) {
      return 'Please enter a valid email address.';
    }
    if (!isValidMobileNumber(data.mobileNumber)) {
      return 'Please enter a valid 10 to 15 digit mobile number.';
    }
    return null;
  }
  if (step === 3) {
    const pw = validatePasswordStrength(data.password);
    if (!pw.valid) {
      return pw.reason || 'Password is too weak.';
    }
    if (data.password !== data.confirmPassword) {
      return 'Password and confirm password do not match.';
    }
    return null;
  }
  return null;
}

export type PublishWizardStep = 1 | 2 | 3 | 4 | 5 | 6;

export interface PublishWizardData {
  title: string;
  shortDescription: string;
  categoryId: number | '';
  githubUrl: string;
  deployedUrl: string;
  documentationUrl: string;
  demoVideoUrl: string;
  projectType: 'individual' | 'team';
  teamLeaderName: string;
}

export function validatePublishStep(
  step: PublishWizardStep,
  data: PublishWizardData
): string | null {
  if (step === 1) {
    if (!data.title.trim() || data.title.trim().length < 3) {
      return 'Project title must be at least 3 characters.';
    }
    if (!data.categoryId) {
      return 'Please select a project category.';
    }
    if (!data.shortDescription.trim() || data.shortDescription.trim().length < 15) {
      return 'Short description must be at least 15 characters.';
    }
    return null;
  }
  if (step === 5) {
    if (!isValidHttpUrl(data.githubUrl, false)) {
      return 'GitHub URL must start with http:// or https://.';
    }
    if (!isValidHttpUrl(data.deployedUrl, false)) {
      return 'Live Deployed URL must start with http:// or https://.';
    }
    if (!isValidHttpUrl(data.documentationUrl, false)) {
      return 'Documentation URL must start with http:// or https://.';
    }
    if (!isValidHttpUrl(data.demoVideoUrl, false)) {
      return 'Demo Video URL must start with http:// or https://.';
    }
    return null;
  }
  if (step === 6) {
    if (data.projectType === 'team' && !data.teamLeaderName.trim()) {
      return 'Please enter the team leader name for a team project.';
    }
    return null;
  }
  return null;
}
