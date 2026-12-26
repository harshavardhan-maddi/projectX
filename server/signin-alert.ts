import type { Request } from 'express';
import { notify } from './auth.js';

/**
 * "Signed in successfully" alert, sent to an account every time it signs in: the
 * device, the time (IST) and the approximate location of the sign-in. Sent in the
 * background so signing in is never slowed down.
 */

/** "Chrome on Windows", "Samsung Internet on Android (SM-G991B)", "Safari on iPhone" */
export function deviceName(ua: string, model?: string): string {
  const browser =
    /Edg(?:e|A|iOS)?\//.test(ua) ? 'Edge'
    : /OPR\/|Opera/.test(ua) ? 'Opera'
    : /SamsungBrowser\//.test(ua) ? 'Samsung Internet'
    : /CriOS\//.test(ua) ? 'Chrome'
    : /FxiOS\/|Firefox\//.test(ua) ? 'Firefox'
    : /Chrome\//.test(ua) ? 'Chrome'
    : /Safari\//.test(ua) && /Version\//.test(ua) ? 'Safari'
    : 'a browser';
  const os =
    /iPhone/.test(ua) ? 'iPhone'
    : /iPad/.test(ua) || (/Macintosh/.test(ua) && /Mobile\//.test(ua)) ? 'iPad'
    : /Android/.test(ua) ? 'Android'
    : /Windows/.test(ua) ? 'Windows'
    : /CrOS/.test(ua) ? 'Chromebook'
    : /Macintosh|Mac OS X/.test(ua) ? 'Mac'
    : /Linux/.test(ua) ? 'Linux'
    : '';
  const cleanModel = (model ?? '').replace(/[^\w .\-+()]/g, '').trim().slice(0, 40);
  const device = os ? `${os}${cleanModel && cleanModel !== 'K' ? ` (${cleanModel})` : ''}` : cleanModel || 'an unknown device';
  return `${browser} on ${device}`;
}

/** "26 Dec 2026, 10:42 am IST" */
export const istTime = (d = new Date()) =>
  `${new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(d)} IST`;

const isPrivateIp = (ip: string) =>
  !ip ||
  ip === '::1' ||
  /^(?:::ffff:)?(?:127\.|10\.|192\.168\.|172\.(?:1[6-9]|2\d|3[01])\.|169\.254\.|0\.)/.test(ip) ||
  /^f[cd]|^fe80/i.test(ip);

const cache = new Map<string, { place: string | null; at: number }>();
const CACHE_MS = 6 * 60 * 60 * 1000;

/**
 * Approximate city of an IP address ("Hyderabad, Telangana, India"), or null.
 * Two free lookup services, each with a short timeout; only the IP is sent.
 */
export async function locateIp(rawIp: string | undefined): Promise<string | null> {
  const ip = (rawIp ?? '').replace(/^::ffff:/, '');
  if (isPrivateIp(ip)) return null;
  const hit = cache.get(ip);
  if (hit && Date.now() - hit.at < CACHE_MS) return hit.place;

  const join = (...parts: unknown[]) => {
    const seen = new Set<string>();
    const list = parts.map((p) => (typeof p === 'string' ? p.trim() : '')).filter((p) => p && !seen.has(p) && seen.add(p));
    return list.length ? list.join(', ').slice(0, 120) : null;
  };
  const lookups: (() => Promise<string | null>)[] = [
    async () => {
      const r = await fetch(`https://ipwho.is/${encodeURIComponent(ip)}?fields=success,city,region,country`, { signal: AbortSignal.timeout(2500) });
      const j: any = await r.json();
      return j?.success ? join(j.city, j.region, j.country) : null;
    },
    async () => {
      const r = await fetch(`https://ipapi.co/${encodeURIComponent(ip)}/json/`, { signal: AbortSignal.timeout(2500) });
      const j: any = await r.json();
      return j && !j.error ? join(j.city, j.region, j.country_name) : null;
    },
  ];
  let place: string | null = null;
  for (const lookup of lookups) {
    try {
      place = await lookup();
      if (place) break;
    } catch {
      /* try the next one */
    }
  }
  cache.set(ip, { place, at: Date.now() });
  if (cache.size > 2000) cache.delete(cache.keys().next().value!);
  return place;
}

/** Where the alert opens, by account type */
const homeFor = (role: string) => (role === 'admin' ? '/admin' : role === 'student' ? '/dashboard' : '/institution');

export function sendSigninAlert(user: { id: string; role: string }, req: Request) {
  const when = istTime();
  const device = deviceName(String(req.headers['user-agent'] ?? ''), typeof req.body?.deviceModel === 'string' ? req.body.deviceModel : undefined);
  void (async () => {
    const place = await locateIp(req.ip).catch(() => null);
    await notify(user.id, {
      title: 'Signed in successfully',
      message: `${device} · ${when} · ${place ?? 'Location unavailable'}. Not you? Change your password now.`,
      type: 'login',
      link: homeFor(user.role),
    });
  })().catch((e) => console.error('Sign-in alert failed:', e?.message ?? e));
}
