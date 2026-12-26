/**
 * Profile and project links, shared by the website and the server so both accept
 * the same things. Each returns the clean https address, or null if it isn't valid.
 */

const GITHUB_USER = /^[A-Za-z0-9](?:[A-Za-z0-9]|-(?=[A-Za-z0-9])){0,38}$/;
/** GitHub paths that are not user profiles */
const GITHUB_RESERVED = new Set(['login', 'signup', 'settings', 'orgs', 'about', 'features', 'explore', 'topics', 'marketplace', 'pricing', 'search', 'new']);

const stripUrl = (raw: string, host: RegExp): string | null => {
  const v = raw.trim().replace(/^@/, '');
  const m = v.match(new RegExp(`^(?:https?:\\/\\/)?(?:www\\.)?${host.source}(\\/.*)?$`, 'i'));
  if (m) return (m[1] ?? '').replace(/^\/+/, '');
  return /[/:.]/.test(v) ? null : v; // a bare username
};

/** "octocat", "@octocat", "github.com/octocat" or "https://github.com/octocat/" → https://github.com/octocat */
export function githubProfileUrl(raw: string): string | null {
  const path = stripUrl(raw, /github\.com/);
  if (path === null) return null;
  const user = path.split(/[/?#]/)[0];
  if (!GITHUB_USER.test(user) || GITHUB_RESERVED.has(user.toLowerCase())) return null;
  return `https://github.com/${user}`;
}

/** A GitHub repository or profile link for an innovation: must be on github.com */
export function githubRepoUrl(raw: string): string | null {
  const v = raw.trim();
  const m = v.match(/^(?:https?:\/\/)?(?:www\.)?github\.com\/([^\s?#]+?)\/?(?:[?#]\S*)?$/i);
  if (!m) return null;
  const [owner, ...rest] = m[1].split('/');
  if (!GITHUB_USER.test(owner)) return null;
  if (rest.some((part) => !/^[A-Za-z0-9._-]+$/.test(part))) return null;
  return `https://github.com/${[owner, ...rest].join('/')}`;
}

/** "in/priya-s", "linkedin.com/in/priya-s" or a full link → https://www.linkedin.com/in/priya-s */
export function linkedinProfileUrl(raw: string): string | null {
  const v = raw.trim();
  const path = stripUrl(v, /(?:[a-z]{2,3}\.)?linkedin\.com/);
  const m = (path ?? (v.startsWith('in/') ? v : '')).match(/^(in|company)\/([A-Za-z0-9\-_%.]{2,100})\/?(?:[?#].*)?$/);
  if (m) return `https://www.linkedin.com/${m[1]}/${m[2]}`;
  // a bare profile name
  if (path !== null && /^[A-Za-z0-9\-_%]{3,100}$/.test(path) && !v.includes('linkedin')) {
    return `https://www.linkedin.com/in/${path}`;
  }
  return null;
}

/** Any other web link: http(s) only */
export const webUrl = (raw: string): string | null => (/^https?:\/\/[^\s]+$/i.test(raw.trim()) ? raw.trim() : null);
