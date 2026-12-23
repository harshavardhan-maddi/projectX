import crypto from 'node:crypto';
import webpush from 'web-push';
import { query, queryOne, execute, type Row } from './db.js';

/**
 * Notifications on people's devices (Web Push). Free: browsers deliver them through
 * their own push services. The keys are made once and kept in app_settings, unless
 * VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY are set, so nothing has to be configured.
 */

export interface PushPayload {
  title: string;
  body: string;
  /** Page to open when the notification is tapped */
  url: string;
  /** Notifications with the same tag replace each other (e.g. one per chat) */
  tag?: string;
}

let ready: Promise<string> | null = null;

async function setting(name: string): Promise<string | undefined> {
  const row = await queryOne<Row>('SELECT value FROM app_settings WHERE name = ?', [name]);
  return row?.value as string | undefined;
}

/** Sets up web-push and returns the public key */
function ensureKeys(): Promise<string> {
  ready ??= (async () => {
    let keys: { publicKey: string; privateKey: string };
    if (process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY) {
      keys = { publicKey: process.env.VAPID_PUBLIC_KEY, privateKey: process.env.VAPID_PRIVATE_KEY };
    } else {
      const saved = await setting('vapid_keys');
      if (!saved) {
        // INSERT IGNORE: if two servers start at once, both end up using the first one's keys
        await execute('INSERT IGNORE INTO app_settings (name, value) VALUES (?, ?)', [
          'vapid_keys',
          JSON.stringify(webpush.generateVAPIDKeys()),
        ]);
      }
      keys = JSON.parse((await setting('vapid_keys'))!);
    }
    // Push services want a way to reach the sender: the site's own address works
    const subject = process.env.VAPID_SUBJECT || (await setting('site_origin')) || 'mailto:admin@example.com';
    webpush.setVapidDetails(subject, keys.publicKey, keys.privateKey);
    return keys.publicKey;
  })().catch((err) => {
    ready = null; // try again next time (e.g. the database was not ready)
    throw err;
  });
  return ready;
}

export const pushPublicKey = ensureKeys;

/** Remembers the site's https address once, for the push "subject" */
export async function rememberOrigin(origin: string | undefined) {
  if (!origin || !/^https:\/\/[^/\s]+$/.test(origin) || process.env.VAPID_SUBJECT) return;
  if (await setting('site_origin')) return;
  await execute('INSERT IGNORE INTO app_settings (name, value) VALUES (?, ?)', ['site_origin', origin]);
  ready = null; // use it from the next push on
}

export const endpointHash = (endpoint: string) => crypto.createHash('sha256').update(endpoint).digest('hex');

/** Sends to every device of this person. Never throws: a failed push must not fail the action. */
export async function pushToUser(userId: string, p: PushPayload): Promise<void> {
  try {
    const subs = await query<Row>('SELECT id, endpoint, p256dh, auth FROM push_subscriptions WHERE user_id = ?', [userId]);
    if (!subs.length) return;
    await ensureKeys();
    const payload = JSON.stringify({
      title: p.title.slice(0, 120),
      body: p.body.length > 240 ? `${p.body.slice(0, 240)}…` : p.body,
      url: p.url.startsWith('/') ? p.url : '/',
      tag: p.tag,
    });
    await Promise.all(
      subs.map((s) =>
        webpush
          .sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, {
            TTL: 24 * 60 * 60,
            urgency: 'high',
          })
          .catch(async (err: { statusCode?: number }) => {
            // 404/410: the browser dropped this subscription (app removed, permission revoked)
            if (err?.statusCode === 404 || err?.statusCode === 410) {
              await execute('DELETE FROM push_subscriptions WHERE id = ?', [s.id]).catch(() => undefined);
            } else {
              console.warn('Push failed:', err?.statusCode ?? err);
            }
          }),
      ),
    );
  } catch (err) {
    console.warn('Push failed:', err);
  }
}

/** Fire and forget, so the request that caused it answers right away */
export function pushLater(userId: string, p: PushPayload) {
  void pushToUser(userId, p);
}
