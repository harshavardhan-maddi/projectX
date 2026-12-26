import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';
import { config } from './config.js';
import { pool } from './db.js';
import { remindMissingGithub } from './reminders.js';
import { startDailyDigest } from './digest.js';

/**
 * Brings the database up to date on startup, so a deployment needs no manual
 * phpMyAdmin import:
 *   1. creates any missing tables (schema.sql is idempotent)
 *   2. adds the default categories if there are none
 *   3. creates the admin (ADMIN_LOGIN_ID / ADMIN_PASSWORD) if no admin exists
 * Retries every 30 s until the database is reachable. Never throws.
 */

export const dbStatus = {
  ready: false,
  adminReady: false,
  problem: null as string | null,
};

const DEFAULT_CATEGORIES = ['Hardware', 'Software', 'Internet of Things (IoT)', 'Hardware + Software'];

const here = path.dirname(fileURLToPath(import.meta.url));
// Works from server/ (tsx) and from server-dist/server/ (compiled)
const SCHEMA_CANDIDATES = [
  path.resolve(here, 'db/schema.sql'),
  path.resolve(here, '../../server/db/schema.sql'),
  path.resolve(process.cwd(), 'server/db/schema.sql'),
];

/** Plain-language explanation of a MySQL connection error. Never includes the password. */
export function explainDbError(err: any): string {
  const where = `${config.db.host}:${config.db.port}`;
  switch (err?.code) {
    case 'ENOTFOUND':
    case 'EAI_AGAIN':
      return `Database host "${config.db.host}" could not be found. Check DB_HOST (on Hostinger it is usually "localhost").`;
    case 'ECONNREFUSED':
      return `Nothing is accepting database connections at ${where}. Check DB_HOST and DB_PORT.`;
    case 'ETIMEDOUT':
    case 'ECONNRESET':
      return `Connecting to the database at ${where} timed out. Check DB_HOST, and Remote MySQL access if the database is on another server.`;
    case 'ER_ACCESS_DENIED_ERROR':
      return `The database rejected user "${config.db.user}". Check DB_USER and DB_PASSWORD.`;
    case 'ER_BAD_DB_ERROR':
      return `Database "${config.db.name}" does not exist. Check DB_NAME (on Hostinger it looks like u123456789_projectx).`;
    case 'ER_TABLEACCESS_DENIED_ERROR':
    case 'ER_SPECIFIC_ACCESS_DENIED_ERROR':
      return `User "${config.db.user}" lacks privileges on "${config.db.name}". Give the user ALL PRIVILEGES on the database in hPanel.`;
    case 'ER_CANT_CREATE_TABLE':
      return `Could not create the tables in "${config.db.name}". The database probably contains other tables with the same names; use an empty database.`;
    case 'ER_DBACCESS_DENIED_ERROR':
      return `User "${config.db.user}" has no access to database "${config.db.name}". Assign the user to the database in hPanel.`;
    default:
      return `Database error: ${err?.code || err?.message || 'unknown'}.`;
  }
}

function schemaStatements(): string[] {
  const file = SCHEMA_CANDIDATES.find((f) => fs.existsSync(f));
  if (!file) throw Object.assign(new Error('server/db/schema.sql is missing from the deployment.'), { code: 'NO_SCHEMA' });
  return fs
    .readFileSync(file, 'utf8')
    .split(/;\s*(?:\r?\n|$)/)
    .map((s) => s.replace(/^\s*--.*$/gm, '').trim())
    .filter(Boolean);
}

// ProjectX's own tables, children first (used only for the opt-in reset of an old-version database)
const PROJECTX_TABLES = [
  'project_visits', 'push_subscriptions', 'app_settings', 'messages', 'comments', 'connections', 'advertisements', 'activity_logs', 'reports', 'notifications', 'recommendations', 'saved_projects',
  'likes', 'projects', 'categories', 'users', 'departments', 'colleges',
];

const MIGRATIONS = [
  // Notification types for comments, connection requests, circle shares, visits and sign-ins
  `ALTER TABLE notifications MODIFY type
     ENUM('like', 'recommendation', 'moderation', 'announcement', 'system', 'comment', 'connection', 'share', 'visit', 'login')
     NOT NULL DEFAULT 'system'`,
];

/** True when a users table from the previous ProjectX version (no login IDs / colleges) exists. */
async function hasOldSchema(): Promise<boolean> {
  const [cols] = await pool.query<any[]>(
    `SELECT COLUMN_NAME AS c FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'users'`,
  );
  if (cols.length === 0) return false; // fresh database
  const names = new Set(cols.map((r) => String(r.c).toLowerCase()));
  return !names.has('login_id') || !names.has('college_id');
}

async function initOnce() {
  if (await hasOldSchema()) {
    if (process.env.RESET_OLD_TABLES === 'yes') {
      const conn = await pool.getConnection();
      try {
        await conn.query('SET FOREIGN_KEY_CHECKS = 0');
        for (const t of PROJECTX_TABLES) await conn.query(`DROP TABLE IF EXISTS \`${t}\``);
        await conn.query('SET FOREIGN_KEY_CHECKS = 1');
      } finally {
        conn.release();
      }
      console.warn('RESET_OLD_TABLES=yes: dropped the old ProjectX tables. Remove that variable now.');
    } else {
      throw Object.assign(
        new Error(
          'The database has tables from an older ProjectX version. Either empty the database in phpMyAdmin, or set RESET_OLD_TABLES=yes and restart once (this deletes the old ProjectX data), then remove that variable.',
        ),
        { code: 'OLD_SCHEMA' },
      );
    }
  }

  for (const sql of schemaStatements()) await pool.query(sql);
  // Changes to tables that already exist (CREATE TABLE IF NOT EXISTS leaves them as they are).
  // Each is safe to run on every start.
  for (const sql of MIGRATIONS) await pool.query(sql);

  const [cats] = await pool.query<any[]>('SELECT COUNT(*) AS n FROM categories');
  if (Number(cats[0]?.n) === 0) {
    for (const [i, name] of DEFAULT_CATEGORIES.entries()) {
      await pool.query('INSERT IGNORE INTO categories (name, sort_order) VALUES (?, ?)', [name, i]);
    }
  }

  const [admins] = await pool.query<any[]>("SELECT COUNT(*) AS n FROM users WHERE role = 'admin'");
  if (Number(admins[0]?.n) > 0) {
    dbStatus.adminReady = true;
    // One-time switch: overwrite the existing admin's login ID and password from
    // ADMIN_LOGIN_ID / ADMIN_PASSWORD. Remove the variable after one restart, or
    // every restart will undo a password changed from the panel.
    if (process.env.RESET_ADMIN_CREDENTIALS === 'yes') {
      if (config.admin.password.length < 8) {
        console.warn('RESET_ADMIN_CREDENTIALS is set but ADMIN_PASSWORD is missing or under 8 characters. Admin not changed.');
      } else {
        const [taken] = await pool.query<any[]>(
          "SELECT id FROM users WHERE login_id = ? AND role <> 'admin' LIMIT 1",
          [config.admin.loginId],
        );
        if (taken.length > 0) {
          console.warn(`RESET_ADMIN_CREDENTIALS: login ID ${config.admin.loginId} already belongs to another account. Admin not changed.`);
        } else {
          await pool.query(
            "UPDATE users SET login_id = ?, password_hash = ? WHERE role = 'admin' ORDER BY (id = 'user-admin') DESC, created_at ASC LIMIT 1",
            [config.admin.loginId, await bcrypt.hash(config.admin.password, 12)],
          );
          console.log(`Admin credentials reset: login ID is now ${config.admin.loginId}. Remove RESET_ADMIN_CREDENTIALS and restart.`);
        }
      }
    }
  } else if (config.admin.password.length >= 8) {
    await pool.query(
      `INSERT IGNORE INTO users (id, login_id, email, password_hash, name, role, status, show_email, show_roll_number)
       VALUES ('user-admin', ?, NULL, ?, ?, 'admin', 'active', 0, 0)`,
      [config.admin.loginId, await bcrypt.hash(config.admin.password, 12), config.admin.name],
    );
    dbStatus.adminReady = true;
    console.log(`Created admin account ${config.admin.loginId}.`);
  } else {
    dbStatus.adminReady = false;
    console.warn('No admin account exists. Set ADMIN_PASSWORD (8+ characters) and restart to create it.');
  }
}

let retryTimer: NodeJS.Timeout | undefined;

export async function initDatabase(): Promise<void> {
  try {
    await initOnce();
    dbStatus.ready = true;
    dbStatus.problem = dbStatus.adminReady
      ? null
      : `No admin account yet. Set ADMIN_PASSWORD (8+ characters) in the environment and restart to create ${config.admin.loginId}.`;
    console.log('Database ready.');
    startDailyDigest();
    remindMissingGithub()
      .then((n) => n && console.log(`Sent ${n} "add your GitHub profile" reminder(s).`))
      .catch((e) => console.error('GitHub reminders failed:', e?.message ?? e));
  } catch (err: any) {
    dbStatus.ready = false;
    dbStatus.problem = ['NO_SCHEMA', 'OLD_SCHEMA'].includes(err?.code) ? err.message : explainDbError(err);
    console.error(`Database not ready: ${dbStatus.problem} Retrying in 30 seconds.`);
    clearTimeout(retryTimer);
    retryTimer = setTimeout(initDatabase, 30_000);
    retryTimer.unref();
  }
}
