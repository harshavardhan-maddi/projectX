import { query, queryOne, execute, type Row } from '../db.js';
import { logActivity, notify, type AuthUser } from '../auth.js';

/**
 * Sarva's data: the queries it answers from and the admin changes it can make.
 * Innovator lookups return PUBLIC information only. A change is checked and
 * described first, and runs only after the admin confirms it (routes/sarva.ts).
 */

type Input = Record<string, unknown>;

const s = (v: unknown, max = 200) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const limitOf = (v: unknown, def = 10, max = 25) => {
  const n = Math.floor(Number(v));
  return Number.isFinite(n) && n > 0 ? Math.min(n, max) : def;
};
const like = (q: string) => `%${q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
const day = (d: unknown) => (d ? new Date(d as string).toISOString().slice(0, 10) : undefined);
const list = (v: unknown): string[] => {
  if (Array.isArray(v)) return v.map(String);
  try {
    const parsed = JSON.parse(String(v ?? '[]'));
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
};

class ToolError extends Error {}

// ---- Public (innovator) lookups ------------------------------------------------------

const PUBLIC_PROJECT = `
  SELECT p.id, p.title, p.category, p.short_description, p.problem_statement, p.proposed_solution,
         p.technologies, p.tools, p.github_url, p.live_url, p.featured, p.created_at,
         p.is_team_project, p.team_members,
         u.id AS publisher_id, u.name AS publisher_name, u.college AS publisher_college,
         u.department AS publisher_department,
         (SELECT COUNT(*) FROM likes l WHERE l.project_id = p.id) AS likes,
         (SELECT COUNT(*) FROM comments c WHERE c.project_id = p.id) AS comments,
         (SELECT COUNT(*) FROM project_visits v WHERE v.project_id = p.id) AS visitors
  FROM projects p JOIN users u ON u.id = p.publisher_id
  WHERE p.status = 'published' AND u.status = 'active'`;

/** Names and ids of a stored team (public: shown on the innovation page) */
const teamOf = (v: unknown): { id?: string; name: string; leader: boolean }[] => {
  try {
    const parsed = typeof v === 'string' ? JSON.parse(v) : v;
    return Array.isArray(parsed)
      ? parsed.filter((m: any) => m?.name).map((m: any) => ({ id: m.userId, name: String(m.name), leader: !!m.isLeader }))
      : [];
  } catch {
    return [];
  }
};

const projectCard = (r: Row) => ({
  id: r.id,
  link: `/project/${r.id}`,
  title: r.title,
  category: r.category,
  summary: r.short_description,
  technologies: list(r.technologies),
  publisher: { id: r.publisher_id, name: r.publisher_name, college: r.publisher_college, department: r.publisher_department },
  stars: Number(r.likes) || 0,
  comments: Number(r.comments) || 0,
  visitors: Number(r.visitors) || 0,
  /** Team names (leader first), or empty for an individual innovation */
  team: r.is_team_project ? teamOf(r.team_members) : [],
  featured: !!r.featured,
  published: day(r.created_at),
});

export async function searchInnovations(i: Input) {
  const where: string[] = [];
  const params: unknown[] = [];
  // Every word must appear somewhere in the innovation (any=true: at least one word)
  const terms = (Array.isArray(i.terms) ? i.terms.map(String) : s(i.query) ? [s(i.query)] : []).slice(0, 6);
  const FIELDS = ['p.title', 'p.short_description', 'p.problem_statement', 'p.proposed_solution', 'p.technologies', 'p.tools', 'p.category'];
  const termSql = terms.map((t) => {
    params.push(...FIELDS.map(() => like(t)));
    return `(${FIELDS.map((f) => `${f} LIKE ?`).join(' OR ')})`;
  });
  if (termSql.length) where.push(`(${termSql.join(i.any ? ' OR ' : ' AND ')})`);
  if (s(i.category)) {
    where.push('p.category = ?');
    params.push(s(i.category));
  }
  if (s(i.college)) {
    where.push('u.college LIKE ?');
    params.push(like(s(i.college)));
  }
  // Only innovations published in the last N hours (today, this week)
  const since = Math.floor(Number(i.sinceHours));
  if (since > 0) where.push(`p.created_at >= NOW() - INTERVAL ${Math.min(since, 24 * 366)} HOUR`);
  if (i.teamOnly) where.push('p.is_team_project = 1');
  const order = i.sort === 'most_starred' ? 'likes DESC, p.created_at DESC' : 'p.created_at DESC';
  const rows = await query<Row>(
    `${PUBLIC_PROJECT} ${where.map((w) => `AND ${w}`).join(' ')} ORDER BY ${order} LIMIT ${limitOf(i.limit)}`,
    params,
  );
  return { count: rows.length, innovations: rows.map(projectCard) };
}

export async function getInnovation(i: Input) {
  const r = await queryOne<Row>(`${PUBLIC_PROJECT} AND p.id = ?`, [s(i.innovation_id, 80)]);
  if (!r) throw new ToolError('No published innovation has that id.');
  return {
    ...projectCard(r),
    problem: r.problem_statement,
    solution: r.proposed_solution,
    tools: list(r.tools),
    github: r.github_url || undefined,
    live: r.live_url || undefined,
  };
}

const PUBLIC_INNOVATOR = `
  SELECT u.id, u.name, u.college, u.department, u.bio, u.github_url, u.linkedin_url, u.portfolio_url, u.created_at,
         (SELECT COUNT(*) FROM projects p WHERE p.publisher_id = u.id AND p.status = 'published') AS published
  FROM users u WHERE u.role = 'student' AND u.status = 'active'`;

const innovatorCard = (r: Row) => ({
  id: r.id,
  link: `/profile/${r.id}`,
  name: r.name,
  college: r.college,
  department: r.department,
  bio: r.bio || undefined,
  publishedInnovations: Number(r.published) || 0,
});

export async function searchInnovators(i: Input) {
  const where: string[] = [];
  const params: unknown[] = [];
  for (const [key, col] of [['query', 'u.name'], ['college', 'u.college'], ['department', 'u.department']] as const) {
    if (s(i[key])) {
      where.push(`${col} LIKE ?`);
      params.push(like(s(i[key])));
    }
  }
  const rows = await query<Row>(
    `${PUBLIC_INNOVATOR} ${where.map((w) => `AND ${w}`).join(' ')} ORDER BY published DESC, u.name LIMIT ${limitOf(i.limit)}`,
    params,
  );
  return { count: rows.length, innovators: rows.map(innovatorCard) };
}

export async function getInnovator(i: Input) {
  const r = await queryOne<Row>(`${PUBLIC_INNOVATOR} AND u.id = ?`, [s(i.innovator_id, 80)]);
  if (!r) throw new ToolError('No innovator has that id.');
  const [projects, teams] = await Promise.all([
    query<Row>(`${PUBLIC_PROJECT} AND p.publisher_id = ? ORDER BY p.created_at DESC LIMIT 50`, [r.id]),
    // Team innovations they are a member of (published by someone else)
    query<Row>(
      `${PUBLIC_PROJECT} AND p.publisher_id <> ? AND p.is_team_project = 1
         AND JSON_SEARCH(p.team_members, 'one', ?, NULL, '$[*].userId') IS NOT NULL
       ORDER BY p.created_at DESC LIMIT 50`,
      [r.id, r.id],
    ),
  ]);
  return {
    ...innovatorCard(r),
    links: { github: r.github_url || undefined, linkedin: r.linkedin_url || undefined, portfolio: r.portfolio_url || undefined },
    innovations: projects.map(projectCard),
    teamInnovations: teams.map(projectCard),
  };
}

export async function categoriesAndColleges() {
  const [cats, colleges, depts] = await Promise.all([
    query<Row>('SELECT name FROM categories ORDER BY sort_order, name'),
    query<Row>('SELECT id, name FROM colleges ORDER BY name'),
    query<Row>('SELECT college_id, name FROM departments ORDER BY name'),
  ]);
  return {
    categories: cats.map((c) => c.name),
    colleges: colleges.map((c) => ({ name: c.name, departments: depts.filter((d) => d.college_id === c.id).map((d) => d.name) })),
  };
}

export async function platformStats() {
  const [p, u, c, top, extra] = await Promise.all([
    queryOne<Row>("SELECT COUNT(*) AS n FROM projects WHERE status = 'published'"),
    queryOne<Row>("SELECT COUNT(*) AS n FROM users WHERE role = 'student' AND status = 'active'"),
    queryOne<Row>('SELECT COUNT(*) AS n FROM colleges'),
    query<Row>("SELECT category, COUNT(*) AS n FROM projects WHERE status = 'published' GROUP BY category ORDER BY n DESC LIMIT 5"),
    queryOne<Row>(
      `SELECT
         (SELECT COUNT(*) FROM projects WHERE status = 'published' AND is_team_project = 1) AS teams,
         (SELECT COUNT(*) FROM projects WHERE status = 'published' AND created_at >= NOW() - INTERVAL 7 DAY) AS this_week,
         (SELECT COUNT(*) FROM likes l JOIN projects p ON p.id = l.project_id WHERE p.status = 'published') AS stars,
         (SELECT COUNT(*) FROM project_visits v JOIN projects p ON p.id = v.project_id WHERE p.status = 'published') AS visitors,
         (SELECT COUNT(*) FROM departments) AS departments`,
    ),
  ]);
  return {
    publishedInnovations: Number(p?.n) || 0,
    innovators: Number(u?.n) || 0,
    colleges: Number(c?.n) || 0,
    departments: Number(extra?.departments) || 0,
    teamInnovations: Number(extra?.teams) || 0,
    publishedThisWeek: Number(extra?.this_week) || 0,
    totalStars: Number(extra?.stars) || 0,
    totalVisitors: Number(extra?.visitors) || 0,
    topCategories: top.map((t) => ({ category: t.category, innovations: Number(t.n) })),
  };
}

// ---- Admin lookups -------------------------------------------------------------------

export async function findUsers(i: Input) {
  const where: string[] = [];
  const params: unknown[] = [];
  const q = s(i.query);
  if (q) {
    where.push('(u.name LIKE ? OR u.email LIKE ? OR u.login_id LIKE ?)');
    params.push(like(q), like(q), like(q));
  }
  for (const key of ['role', 'status'] as const) {
    if (s(i[key])) {
      where.push(`u.${key} = ?`);
      params.push(s(i[key]));
    }
  }
  if (s(i.college)) {
    where.push('u.college LIKE ?');
    params.push(like(s(i.college)));
  }
  const rows = await query<Row>(
    `SELECT u.id, u.name, u.role, u.status, u.email, u.login_id, u.college, u.department, u.created_at,
            (SELECT COUNT(*) FROM projects p WHERE p.publisher_id = u.id) AS innovations
     FROM users u ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
     ORDER BY u.created_at DESC LIMIT ${limitOf(i.limit)}`,
    params,
  );
  return {
    count: rows.length,
    users: rows.map((r) => ({
      id: r.id,
      name: r.name,
      role: r.role,
      status: r.status,
      signsInWith: r.role === 'student' ? { email: r.email } : { loginId: r.login_id },
      college: r.college || undefined,
      department: r.department || undefined,
      innovations: Number(r.innovations) || 0,
      joined: day(r.created_at),
    })),
  };
}

export async function findInnovations(i: Input) {
  const where: string[] = [];
  const params: unknown[] = [];
  const q = s(i.query);
  if (q) {
    where.push('(p.title LIKE ? OR u.name LIKE ?)');
    params.push(like(q), like(q));
  }
  if (s(i.status)) {
    where.push('p.status = ?');
    params.push(s(i.status));
  }
  const rows = await query<Row>(
    `SELECT p.id, p.title, p.status, p.featured, p.category, p.created_at, u.id AS uid, u.name AS uname, u.college
     FROM projects p JOIN users u ON u.id = p.publisher_id
     ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
     ORDER BY p.created_at DESC LIMIT ${limitOf(i.limit)}`,
    params,
  );
  return {
    count: rows.length,
    innovations: rows.map((r) => ({
      id: r.id,
      link: `/project/${r.id}`,
      title: r.title,
      status: r.status,
      featured: !!r.featured,
      category: r.category,
      publisher: { id: r.uid, name: r.uname, college: r.college },
      created: day(r.created_at),
    })),
  };
}

const LOGIN_ID_RE = /^[A-Z0-9._-]{3,32}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** A checked change, ready to show the admin and then run */
export interface PlannedChange {
  summary: string;
  danger: boolean;
  run: () => Promise<string>;
}

async function targetUser(id: unknown, me: AuthUser) {
  const u = await queryOne<Row>('SELECT * FROM users WHERE id = ?', [s(id, 80)]);
  if (!u) throw new ToolError('No account has that id. Try "find user …" first.');
  if (u.role === 'admin') throw new ToolError('Sarva cannot change the admin account. Use Account settings in the admin panel.');
  if (u.id === me.id) throw new ToolError('Sarva cannot change your own account.');
  return u;
}

const who = (u: Row) =>
  `${u.name} (${u.role === 'student' ? 'innovator' : `${u.role} login`}${u.college ? `, ${u.college}` : ''})`;

/** Checks a change and describes it. Throws ToolError if it can't be done. */
export async function planChange(name: string, i: Input, me: AuthUser): Promise<PlannedChange> {
  switch (name) {
    case 'change_user_login': {
      const u = await targetUser(i.user_id, me);
      if (u.role === 'student') {
        const email = s(i.new_login, 255).toLowerCase();
        if (!EMAIL_RE.test(email)) throw new ToolError('That is not a valid email address.');
        if (email === u.email) throw new ToolError('That is already their email.');
        if (await queryOne('SELECT id FROM users WHERE email = ? AND id <> ?', [email, u.id])) {
          throw new ToolError('Another account already uses that email.');
        }
        return {
          summary: `Change the sign-in email of ${who(u)} from ${u.email} to ${email}`,
          danger: false,
          run: async () => {
            await execute('UPDATE users SET email = ? WHERE id = ?', [email, u.id]);
            await logActivity(me, `Sarva: changed sign-in email of ${u.name}`, `${u.email} → ${email}`);
            return `Done. ${u.name} now signs in with ${email}.`;
          },
        };
      }
      const loginId = s(i.new_login, 64).toUpperCase();
      if (!LOGIN_ID_RE.test(loginId)) throw new ToolError('Login IDs use letters, numbers, dot, dash or underscore, 3-32 characters.');
      if (loginId === u.login_id) throw new ToolError('That is already their login ID.');
      if (await queryOne('SELECT id FROM users WHERE login_id = ? AND id <> ?', [loginId, u.id])) {
        throw new ToolError('Another account already uses that login ID.');
      }
      return {
        summary: `Change the login ID of ${who(u)} from ${u.login_id} to ${loginId}`,
        danger: false,
        run: async () => {
          await execute('UPDATE users SET login_id = ? WHERE id = ?', [loginId, u.id]);
          await logActivity(me, `Sarva: changed login ID of ${u.name}`, `${u.login_id} → ${loginId}`);
          return `Done. ${u.name} now signs in with login ID ${loginId}.`;
        },
      };
    }

    case 'rename_user': {
      const u = await targetUser(i.user_id, me);
      const name = s(i.new_name, 150);
      if (name.length < 2) throw new ToolError('Please give a name of at least 2 characters.');
      if (name === u.name) throw new ToolError('That is already their name.');
      return {
        summary: `Rename ${who(u)} to "${name}"`,
        danger: false,
        run: async () => {
          await execute('UPDATE users SET name = ? WHERE id = ?', [name, u.id]);
          await logActivity(me, `Sarva: renamed ${u.name} to ${name}`);
          return `Done. Renamed to ${name}.`;
        },
      };
    }

    case 'set_user_status': {
      const u = await targetUser(i.user_id, me);
      const status = i.status === 'suspended' ? 'suspended' : i.status === 'active' ? 'active' : null;
      if (!status) throw new ToolError('Status must be active or suspended.');
      if (status === u.status) throw new ToolError(`That account is already ${status}.`);
      return {
        summary:
          status === 'suspended'
            ? `Suspend ${who(u)}: they can't sign in and their innovations are hidden`
            : `Make ${who(u)} active again`,
        danger: status === 'suspended',
        run: async () => {
          await execute('UPDATE users SET status = ? WHERE id = ?', [status, u.id]);
          await logActivity(me, `Sarva: set ${u.name} to ${status}`);
          return `Done. ${u.name} is now ${status}.`;
        },
      };
    }

    case 'delete_user': {
      const u = await targetUser(i.user_id, me);
      const n = await queryOne<Row>('SELECT COUNT(*) AS n FROM projects WHERE publisher_id = ?', [u.id]);
      const count = Number(n?.n) || 0;
      return {
        summary: `Permanently delete ${who(u)}${
          count ? ` and their ${count} ${count === 1 ? 'innovation' : 'innovations'}` : ''
        }, with all their comments, chats and connections. This cannot be undone.`,
        danger: true,
        run: async () => {
          await execute('DELETE FROM users WHERE id = ?', [u.id]);
          await logActivity(me, `Sarva: deleted account ${u.name}`, `${u.role}, ${count} innovation(s)`);
          return `Done. ${u.name}'s account was deleted.`;
        },
      };
    }

    case 'update_innovation': {
      const p = await queryOne<Row>(
        'SELECT p.*, u.name AS uname FROM projects p JOIN users u ON u.id = p.publisher_id WHERE p.id = ?',
        [s(i.innovation_id, 80)],
      );
      if (!p) throw new ToolError('No innovation has that id. Try "find innovation …" first.');
      const sets: string[] = [];
      const params: unknown[] = [];
      const parts: string[] = [];
      if (i.title !== undefined) {
        const title = s(i.title, 255);
        if (title.length < 3) throw new ToolError('A title needs at least 3 characters.');
        if (title !== p.title) {
          sets.push('title = ?');
          params.push(title);
          parts.push(`title to "${title}"`);
        }
      }
      if (i.status !== undefined) {
        if (!['published', 'draft', 'under_review', 'rejected'].includes(String(i.status))) throw new ToolError('Invalid status.');
        if (i.status !== p.status) {
          sets.push('status = ?');
          params.push(i.status);
          parts.push(`status from ${p.status} to ${i.status}`);
        }
      }
      if (i.featured !== undefined && !!i.featured !== !!p.featured) {
        sets.push('featured = ?');
        params.push(i.featured ? 1 : 0);
        parts.push(i.featured ? 'mark it featured' : 'remove it from featured');
      }
      if (!sets.length) throw new ToolError('Nothing would change: give a new title, status or featured value.');
      return {
        summary: `Update "${p.title}" by ${p.uname}: ${parts.join('; ')}`,
        danger: i.status === 'rejected',
        run: async () => {
          await execute(`UPDATE projects SET ${sets.join(', ')} WHERE id = ?`, [...params, p.id]);
          if (i.status !== undefined && i.status !== p.status) {
            await notify(p.publisher_id, {
              title: 'Project status updated',
              message: `"${p.title}" is now ${String(i.status).replace('_', ' ')}.`,
              type: 'moderation',
              link: `/project/${p.id}`,
            });
          }
          await logActivity(me, `Sarva: updated "${p.title}"`, parts.join('; '));
          return `Done. Updated "${p.title}": ${parts.join('; ')}.`;
        },
      };
    }

    case 'delete_innovation': {
      const p = await queryOne<Row>(
        'SELECT p.id, p.title, p.publisher_id, u.name AS uname FROM projects p JOIN users u ON u.id = p.publisher_id WHERE p.id = ?',
        [s(i.innovation_id, 80)],
      );
      if (!p) throw new ToolError('No innovation has that id. Try "find innovation …" first.');
      const reason = s(i.reason, 300);
      return {
        summary: `Permanently delete "${p.title}" by ${p.uname}, with its stars, comments and reports. This cannot be undone.${
          reason ? ` Reason sent to the publisher: "${reason}"` : ''
        }`,
        danger: true,
        run: async () => {
          await execute('DELETE FROM projects WHERE id = ?', [p.id]);
          await notify(p.publisher_id, {
            title: 'Innovation removed',
            message: `"${p.title}" was removed by the ProjectX admin.${reason ? ` Reason: ${reason}` : ''}`,
            type: 'moderation',
            link: '/dashboard',
          });
          await logActivity(me, `Sarva: deleted innovation "${p.title}"`, reason);
          return `Done. "${p.title}" was deleted and ${p.uname} was notified.`;
        },
      };
    }
  }
  throw new ToolError(`Unknown change ${name}.`);
}

export { ToolError };
