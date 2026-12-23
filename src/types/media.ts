/**
 * Picture links people paste: a Google Drive share link opens Drive's viewer page,
 * not the picture, so it cannot go in an <img>. These helpers turn it into a direct
 * picture address. The file must be shared as "Anyone with the link".
 */

/** The file id in a Google Drive link, or null if it isn't one */
export function driveFileId(url: string | undefined | null): string | null {
  if (!url) return null;
  let u: URL;
  try {
    u = new URL(url.trim());
  } catch {
    return null;
  }
  if (!/(^|\.)(drive|docs)\.google\.com$/.test(u.hostname)) return null;
  // https://drive.google.com/file/d/<id>/view?usp=sharing
  const path = u.pathname.match(/\/file\/(?:u\/\d+\/)?d\/([\w-]{10,})/);
  if (path) return path[1];
  // https://drive.google.com/open?id=<id>, /uc?id=<id>&export=view, /thumbnail?id=<id>
  const id = u.searchParams.get('id');
  return id && /^[\w-]{10,}$/.test(id) ? id : null;
}

/** True for a Drive folder link, which can never be shown as a picture */
export const isDriveFolder = (url: string | undefined | null): boolean =>
  !!url && /(drive|docs)\.google\.com\/.*\/folders\//.test(url);

/** An address an <img> can show: Drive links become direct links, anything else is unchanged */
export function pictureSrc(url: string | undefined | null): string | undefined {
  if (!url) return undefined;
  const id = driveFileId(url);
  return id ? `https://lh3.googleusercontent.com/d/${id}` : url.trim();
}
