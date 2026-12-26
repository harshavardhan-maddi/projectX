import { query } from './db.js';
import { notify } from './auth.js';

/** Where the reminder opens: a page that only asks for the GitHub and LinkedIn profiles */
export const ADD_GITHUB_PATH = '/add-github';

/**
 * A GitHub profile is required for innovators. Those who signed up before it was
 * (and have none) get one reminder, on ProjectX and on their devices. A user who
 * already got it is skipped, so restarts never repeat it.
 */
export async function remindMissingGithub(): Promise<number> {
  const rows = await query<{ id: string }>(
    `SELECT u.id FROM users u
     WHERE u.role = 'student' AND u.status = 'active' AND (u.github_url IS NULL OR u.github_url = '')
       AND NOT EXISTS (SELECT 1 FROM notifications n WHERE n.user_id = u.id AND n.link = ?)`,
    [ADD_GITHUB_PATH],
  );
  for (const r of rows) {
    await notify(r.id, {
      title: 'Add your GitHub profile now',
      message: 'ProjectX now shows every innovator\'s GitHub. Add yours (and LinkedIn) so others can see your work.',
      type: 'system',
      link: ADD_GITHUB_PATH,
    });
  }
  return rows.length;
}
