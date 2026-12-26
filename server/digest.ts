import { query, queryOne, execute, type Row } from './db.js';
import { notify } from './auth.js';

/**
 * Once a day (about 6 PM IST) every active innovator gets one notification, on
 * ProjectX and on their devices, to bring them back. Each gets the first that fits:
 *   1. new innovations by others in the last 24 hours
 *   2. stars and new visitors their own innovations got in the last 24 hours
 *   3. if they haven't published yet: a nudge to publish their first innovation
 *   4. the most starred innovation of the week
 *   5. a rotating tip about ProjectX
 * The day it last ran is kept in app_settings, so restarts never send it twice.
 */

const SEND_HOUR_IST = 18;
const DAY_KEY = 'daily_digest_day';

/** Today's date and hour in India: { day: '2026-12-26', hour: 18 } */
function istNow(d = new Date()) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' })
      .formatToParts(d)
      .map((p) => [p.type, p.value]),
  );
  return { day: `${parts.year}-${parts.month}-${parts.day}`, hour: Number(parts.hour) };
}

const TIPS: { title: string; message: string; link: string }[] = [
  { title: 'Discover something new', message: 'Innovators are building cool things on ProjectX. Explore today\'s innovations and star your favourites.', link: '/' },
  { title: 'Grow your circle', message: 'Connect with innovators from your college and beyond. See who you may know in My Circle.', link: '/circle?tab=suggestions' },
  { title: 'Ask Sarva', message: 'Looking for ideas? Ask Sarva for the most starred innovations, or innovations from your college.', link: '/' },
  { title: 'Built something with friends?', message: 'Publish it as a team on ProjectX and every team mate gets the credit.', link: '/publish' },
  { title: 'Stay in the loop', message: 'Turn on device notifications so you never miss a star, comment or message.', link: '/notifications' },
];

const quote = (t: string) => `"${t.length > 60 ? `${t.slice(0, 57)}…` : t}"`;

/** The message for one innovator, given today's shared facts */
export function digestFor(
  user: { id: string; published: number; stars24: number; visitors24: number },
  fresh: { id: string; title: string; publisher_id: string; publisher_name: string }[],
  weeklyTop: { id: string; title: string; publisher_id: string; likes: number } | null,
  dayNumber: number,
): { title: string; message: string; link: string } {
  const others = fresh.filter((p) => p.publisher_id !== user.id);
  if (others.length === 1) {
    const p = others[0];
    return { title: 'New on ProjectX today', message: `${quote(p.title)} by ${p.publisher_name} was just published. Take a look!`, link: `/project/${p.id}` };
  }
  if (others.length > 1) {
    const p = others[0];
    return {
      title: `${others.length} new innovations today`,
      message: `${others.length} new innovations on ProjectX today, like ${quote(p.title)} by ${p.publisher_name}. See what's new!`,
      link: '/',
    };
  }
  if (user.stars24 || user.visitors24) {
    const bits = [
      user.stars24 && `${user.stars24} ${user.stars24 === 1 ? 'star' : 'stars'}`,
      user.visitors24 && `${user.visitors24} new ${user.visitors24 === 1 ? 'visitor' : 'visitors'}`,
    ].filter(Boolean);
    return { title: 'Your innovations are getting noticed', message: `Your innovations got ${bits.join(' and ')} today. Keep it up!`, link: '/dashboard' };
  }
  if (!user.published) {
    return {
      title: 'Share your first innovation',
      message: 'You haven\'t published on ProjectX yet. Share what you\'ve built, alone or as a team, and get stars and visitors.',
      link: '/publish',
    };
  }
  if (weeklyTop && weeklyTop.publisher_id !== user.id && weeklyTop.likes > 0) {
    return { title: 'Most starred this week', message: `Have you seen ${quote(weeklyTop.title)}? It's the most starred innovation this week.`, link: `/project/${weeklyTop.id}` };
  }
  return TIPS[dayNumber % TIPS.length];
}

/** Send today's notifications to every active innovator. Returns how many were sent. */
export async function sendDailyDigest(dayNumber = Math.floor(Date.now() / 86_400_000)): Promise<number> {
  const [fresh, top, users] = await Promise.all([
    query<Row>(
      `SELECT p.id, p.title, p.publisher_id, u.name AS publisher_name
       FROM projects p JOIN users u ON u.id = p.publisher_id
       WHERE p.status = 'published' AND u.status = 'active' AND p.created_at >= NOW() - INTERVAL 24 HOUR
       ORDER BY p.created_at DESC LIMIT 50`,
    ),
    queryOne<Row>(
      `SELECT p.id, p.title, p.publisher_id, COUNT(l.id) AS likes
       FROM projects p JOIN likes l ON l.project_id = p.id AND l.created_at >= NOW() - INTERVAL 7 DAY
       WHERE p.status = 'published'
       GROUP BY p.id, p.title, p.publisher_id ORDER BY likes DESC, p.created_at DESC LIMIT 1`,
    ),
    query<Row>(
      `SELECT u.id,
         (SELECT COUNT(*) FROM projects p WHERE p.publisher_id = u.id AND p.status = 'published') AS published,
         (SELECT COUNT(*) FROM likes l JOIN projects p ON p.id = l.project_id
           WHERE p.publisher_id = u.id AND l.created_at >= NOW() - INTERVAL 24 HOUR) AS stars24,
         (SELECT COUNT(*) FROM project_visits v JOIN projects p ON p.id = v.project_id
           WHERE p.publisher_id = u.id AND v.created_at >= NOW() - INTERVAL 24 HOUR) AS visitors24
       FROM users u WHERE u.role = 'student' AND u.status = 'active'`,
    ),
  ]);
  const weeklyTop = top ? { id: top.id, title: top.title, publisher_id: top.publisher_id, likes: Number(top.likes) || 0 } : null;
  const list = fresh.map((p) => ({ id: p.id, title: p.title, publisher_id: p.publisher_id, publisher_name: p.publisher_name }));
  let sent = 0;
  for (const u of users) {
    const n = digestFor(
      { id: u.id, published: Number(u.published) || 0, stars24: Number(u.stars24) || 0, visitors24: Number(u.visitors24) || 0 },
      list,
      weeklyTop,
      dayNumber,
    );
    try {
      await notify(u.id, { ...n, type: 'announcement' });
      sent++;
    } catch (e: any) {
      console.error('Daily notification failed for one innovator:', e?.message ?? e);
    }
  }
  return sent;
}

/** Runs the digest once a day, at or after SEND_HOUR_IST. Safe across restarts. */
async function tick() {
  const now = istNow();
  if (now.hour < SEND_HOUR_IST) return;
  // Claim today: only one run (and one process) sends it
  await execute('INSERT IGNORE INTO app_settings (name, value) VALUES (?, ?)', [DAY_KEY, '']);
  const claim = await execute('UPDATE app_settings SET value = ? WHERE name = ? AND value <> ?', [now.day, DAY_KEY, now.day]);
  if (claim.affectedRows !== 1) return;
  const sent = await sendDailyDigest();
  console.log(`Daily notification sent to ${sent} innovator(s) for ${now.day}.`);
}

let timer: NodeJS.Timeout | undefined;
export function startDailyDigest() {
  if (timer) return;
  const run = () => tick().catch((e) => console.error('Daily notification failed:', e?.message ?? e));
  run();
  timer = setInterval(run, 10 * 60 * 1000); // check every 10 minutes
  timer.unref();
}
