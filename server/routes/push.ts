import { Router } from 'express';
import { requireAuth, newId } from '../auth.js';
import { ah, badRequest, rateLimit } from '../http.js';
import { query, execute, type Row } from '../db.js';
import { endpointHash, pushPublicKey, pushToUser, rememberOrigin } from '../push.js';

/** Turning device notifications on and off */
export const pushRouter = Router();
pushRouter.use(requireAuth);

const MAX_DEVICES = 10;
const B64URL = /^[A-Za-z0-9_-]{8,200}={0,2}$/;

pushRouter.get(
  '/key',
  ah(async (_req, res) => {
    res.json({ publicKey: await pushPublicKey() });
  }),
);

/** Body: the browser's PushSubscription as JSON. The device then belongs to whoever is signed in. */
pushRouter.post(
  '/subscribe',
  rateLimit({ windowMs: 60_000, max: 20, message: 'Please wait a moment.' }),
  ah(async (req, res) => {
    const sub = req.body?.subscription;
    const endpoint = typeof sub?.endpoint === 'string' ? sub.endpoint : '';
    const p256dh = sub?.keys?.p256dh;
    const auth = sub?.keys?.auth;
    let ok = false;
    try {
      ok = new URL(endpoint).protocol === 'https:' && endpoint.length <= 2_000;
    } catch {
      ok = false;
    }
    if (!ok || typeof p256dh !== 'string' || typeof auth !== 'string' || !B64URL.test(p256dh) || !B64URL.test(auth)) {
      return badRequest(res, 'That is not a valid notification subscription.');
    }
    const me = req.user!.id;
    await execute(
      `INSERT INTO push_subscriptions (id, user_id, endpoint, endpoint_hash, p256dh, auth) VALUES (?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE user_id = VALUES(user_id), endpoint = VALUES(endpoint), p256dh = VALUES(p256dh), auth = VALUES(auth)`,
      [newId('push'), me, endpoint, endpointHash(endpoint), p256dh, auth],
    );
    // Keep the newest few devices per person
    const extra = await query<Row>(
      `SELECT id FROM push_subscriptions WHERE user_id = ? ORDER BY updated_at DESC LIMIT 100 OFFSET ${MAX_DEVICES}`,
      [me],
    );
    for (const r of extra) await execute('DELETE FROM push_subscriptions WHERE id = ?', [r.id]);
    await rememberOrigin(req.get('origin')).catch(() => undefined);
    if (req.body?.test === true) {
      await pushToUser(me, {
        title: 'Notifications are on 🎉',
        body: 'You will hear about new messages, connection requests and stars here.',
        url: '/notifications',
        tag: 'welcome',
      });
    }
    res.json({ ok: true });
  }),
);

/** On sign-out or "turn off": this device stops getting this person's notifications */
pushRouter.post(
  '/unsubscribe',
  ah(async (req, res) => {
    const endpoint = typeof req.body?.endpoint === 'string' ? req.body.endpoint : '';
    if (endpoint) {
      await execute('DELETE FROM push_subscriptions WHERE endpoint_hash = ? AND user_id = ?', [endpointHash(endpoint), req.user!.id]);
    }
    res.json({ ok: true });
  }),
);
