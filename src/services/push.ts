import { api } from './api';

/**
 * Device notifications (Web Push). The browser asks the person once; after that,
 * new messages, connection requests, stars and comments appear on the phone or
 * computer even when ProjectX is closed.
 */

export type PushState =
  | 'unsupported' // this browser can't do it
  | 'ios-install' // iPhone/iPad: only works once added to the Home Screen
  | 'default' // not asked yet
  | 'denied' // blocked in the browser's settings
  | 'on';

const isIOS = () =>
  /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isStandalone = () =>
  window.matchMedia?.('(display-mode: standalone)').matches || (navigator as unknown as { standalone?: boolean }).standalone === true;
const supported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

export function pushState(): PushState {
  if (!supported()) return isIOS() && !isStandalone() ? 'ios-install' : 'unsupported';
  if (Notification.permission === 'denied') return 'denied';
  if (Notification.permission === 'granted') return 'on';
  return 'default';
}

function registration(): Promise<ServiceWorkerRegistration> {
  return navigator.serviceWorker.register('/sw.js', { scope: '/' }).then(() => navigator.serviceWorker.ready);
}

function keyBytes(base64url: string): Uint8Array<ArrayBuffer> {
  const raw = atob((base64url + '='.repeat((4 - (base64url.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/'));
  const bytes = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  return bytes;
}

/** Links this device to the signed-in person (asking for permission first if needed) */
async function subscribe(test: boolean): Promise<void> {
  const reg = await registration();
  const { publicKey } = await api.push.key();
  let sub = await reg.pushManager.getSubscription();
  // Made with another server key (e.g. a reset): start over
  if (sub) {
    const current = sub.options?.applicationServerKey;
    if (current && btoa(String.fromCharCode(...new Uint8Array(current))) !== btoa(String.fromCharCode(...keyBytes(publicKey)))) {
      await sub.unsubscribe().catch(() => undefined);
      sub = null;
    }
  }
  sub ??= await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(publicKey) });
  await api.push.subscribe(sub.toJSON(), test);
}

/** From a tap on "Turn on": asks the browser, then subscribes and sends a test notification */
export async function turnOnPush(): Promise<PushState> {
  if (!supported()) return pushState();
  const permission = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
  if (permission !== 'granted') return pushState();
  await subscribe(true);
  return 'on';
}

/** After sign-in, when permission was given before: make sure this device is linked to this person */
export async function syncPush(): Promise<void> {
  if (pushState() !== 'on') return;
  await subscribe(false);
}

/** On sign-out or "turn off": this device stops getting this person's notifications */
export async function unlinkPush(): Promise<void> {
  if (!supported()) return;
  const reg = await navigator.serviceWorker.getRegistration('/');
  const sub = await reg?.pushManager.getSubscription();
  if (sub) await api.push.unsubscribe(sub.endpoint).catch(() => undefined);
}

/** "Turn off" on this device */
export async function turnOffPush(): Promise<void> {
  if (!supported()) return;
  const reg = await navigator.serviceWorker.getRegistration('/');
  const sub = await reg?.pushManager.getSubscription();
  if (sub) {
    await api.push.unsubscribe(sub.endpoint).catch(() => undefined);
    await sub.unsubscribe().catch(() => undefined);
  }
}

/** Whether this device is linked right now (permission alone is not enough) */
export async function isPushOn(): Promise<boolean> {
  if (pushState() !== 'on') return false;
  const reg = await navigator.serviceWorker.getRegistration('/');
  return !!(await reg?.pushManager.getSubscription());
}
