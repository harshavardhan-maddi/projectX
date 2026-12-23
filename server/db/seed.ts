/**
 * Create the tables and the starting data for a fresh deployment.
 * Nothing else is created: no sample users, colleges or innovations.
 *
 *   npm run db:setup                 apply schema + create the admin, straight into the DB in .env
 *   npm run db:setup -- --reset      DROP every ProjectX table first (wipes all data!), then as above
 *   npm run db:seed-sql              write server/db/seed.sql for a phpMyAdmin import (no DB needed)
 *
 * Starting data:
 *   - the platform administrator: ADMIN_LOGIN_ID (default ProjectXSA) / ADMIN_PASSWORD
 *   - the default innovation categories
 *
 * Colleges, college logins, departments and department logins are created by the
 * admin from the Administrator Panel after deployment. Innovators register themselves.
 */
import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mysql from 'mysql2/promise';
import bcrypt from 'bcryptjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const sqlOut = args.includes('--sql') ? path.join(here, 'seed.sql') : null;
const reset = args.includes('--reset');

const ADMIN_LOGIN_ID = (process.env.ADMIN_LOGIN_ID || 'ProjectXSA').trim().toUpperCase();
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD ?? '';
const ADMIN_NAME = process.env.ADMIN_NAME || 'Platform Administrator';

const DEFAULT_CATEGORIES = ['Hardware', 'Software', 'Internet of Things (IoT)', 'Hardware + Software'];

// Child tables first so foreign keys don't block the drop
const TABLES = [
  'messages',
  'comments',
  'connections',
  'advertisements',
  'activity_logs',
  'reports',
  'notifications',
  'recommendations',
  'saved_projects',
  'likes',
  'projects',
  'categories',
  'users',
  'departments',
  'colleges',
];

type Stmt = [string, unknown[]];

async function buildStatements(): Promise<Stmt[]> {
  const out: Stmt[] = [];
  DEFAULT_CATEGORIES.forEach((name, i) =>
    out.push(['INSERT IGNORE INTO categories (name, sort_order) VALUES (?, ?)', [name, i]]),
  );
  out.push([
    `INSERT IGNORE INTO users (id, login_id, email, password_hash, name, role, status, show_email, show_roll_number)
     VALUES (?, ?, NULL, ?, ?, 'admin', 'active', 0, 0)`,
    ['user-admin', ADMIN_LOGIN_ID, await bcrypt.hash(ADMIN_PASSWORD, 12), ADMIN_NAME],
  ]);
  return out;
}

async function main() {
  if (!ADMIN_PASSWORD) {
    throw new Error('Set ADMIN_PASSWORD in .env before seeding (it becomes the admin password).');
  }
  if (ADMIN_PASSWORD.length < 8) throw new Error('ADMIN_PASSWORD must be at least 8 characters.');

  const schema = fs.readFileSync(path.join(here, 'schema.sql'), 'utf8');
  const statements = await buildStatements();

  if (sqlOut) {
    const body = statements.map(([sql, params]) => mysql.format(sql.replace(/\s+/g, ' ').trim(), params) + ';');
    fs.writeFileSync(
      sqlOut,
      [
        '-- ProjectX starting data. Import AFTER schema.sql (phpMyAdmin > Import).',
        `-- Generated ${new Date().toISOString()}. Contains a password hash: do not commit or share.`,
        'SET NAMES utf8mb4;',
        "SET time_zone = '+00:00';",
        ...body,
        '',
      ].join('\n'),
    );
    console.log(`Wrote ${path.relative(process.cwd(), sqlOut)} (${statements.length} statements)`);
    console.log(`Admin login ID: ${ADMIN_LOGIN_ID} (password from ADMIN_PASSWORD)`);
    return;
  }

  const conn = await mysql.createConnection({
    // DATABASE_URL (mysql://user:password@host:port/database) wins over the DB_* variables
    ...(process.env.DATABASE_URL ? { uri: process.env.DATABASE_URL } : {}),
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD ?? '',
    database: process.env.DB_NAME || 'projectx',
    multipleStatements: true,
    charset: 'utf8mb4',
    timezone: 'Z',
  });
  try {
    if (reset) {
      await conn.query('SET FOREIGN_KEY_CHECKS = 0');
      for (const t of TABLES) await conn.query(`DROP TABLE IF EXISTS \`${t}\``);
      await conn.query('SET FOREIGN_KEY_CHECKS = 1');
      console.log('Dropped existing tables.');
    }
    await conn.query(schema);
    console.log('Schema applied.');
    for (const [sql, params] of statements) await conn.query(sql, params);
    console.log('Starting data loaded.');
    console.log(`Admin login ID: ${ADMIN_LOGIN_ID} (password from ADMIN_PASSWORD)`);
  } finally {
    await conn.end();
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
