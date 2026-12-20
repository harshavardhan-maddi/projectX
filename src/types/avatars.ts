/**
 * The cartoon avatars innovators choose from (drawn by scripts/generate-avatars.cjs
 * into public/avatars/innovators/). Shared by the server, which only accepts
 * these, and the avatar picker.
 */
export const INNOVATOR_AVATAR_COUNT = 16;

export const INNOVATOR_AVATARS: string[] = Array.from(
  { length: INNOVATOR_AVATAR_COUNT },
  (_, i) => `/avatars/innovators/${String(i + 1).padStart(2, '0')}.svg`,
);

/** A stable avatar for an innovator who has not picked one, so each looks different. */
export function defaultInnovatorAvatar(userId: string): string {
  let hash = 0;
  for (const ch of userId) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return INNOVATOR_AVATARS[hash % INNOVATOR_AVATARS.length];
}

export const isInnovatorAvatar = (url: unknown): url is string =>
  typeof url === 'string' && INNOVATOR_AVATARS.includes(url);
