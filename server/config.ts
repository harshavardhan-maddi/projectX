import 'dotenv/config';

const isProduction = process.env.NODE_ENV === 'production';

/**
 * Problems found in the environment. The server never exits because of these:
 * it starts anyway and reports them on every page and on /api/health, so a
 * misconfigured deployment explains itself instead of showing a bare 503.
 */
export const configErrors: string[] = [];

function required(name: string, devFallback: string): string {
  const value = process.env[name];
  if (value) return value;
  if (isProduction) configErrors.push(`Environment variable ${name} is not set.`);
  return devFallback;
}

/**
 * DATABASE_URL (mysql://user:password@host:port/database), as some hosts set it,
 * takes precedence over the separate DB_* variables.
 */
function dbFromUrl(raw: string | undefined) {
  if (!raw) return null;
  try {
    const url = new URL(raw);
    if (!/^(mysql|mariadb):$/.test(url.protocol)) throw new Error('not mysql');
    const name = decodeURIComponent(url.pathname.replace(/^\//, ''));
    const user = decodeURIComponent(url.username);
    if (!url.hostname || !user || !name) throw new Error('incomplete');
    return {
      host: url.hostname,
      port: Number(url.port) || 3306,
      user,
      password: decodeURIComponent(url.password),
      name,
    };
  } catch {
    configErrors.push('DATABASE_URL is not a valid MySQL URL. Expected mysql://user:password@host:3306/database.');
    return null;
  }
}

const dbUrl = dbFromUrl(process.env.DATABASE_URL);

export const config = {
  isProduction,
  // Hosts (Hostinger included) assign the port through PORT; 3000 is their expected fallback
  port: Number(process.env.PORT) || 3000,
  db: {
    ...(dbUrl ?? {
      host: process.env.DB_HOST || 'localhost',
      port: Number(process.env.DB_PORT) || 3306,
      user: required('DB_USER', 'root'),
      password: process.env.DB_PASSWORD ?? '',
      name: required('DB_NAME', 'projectx'),
    }),
    connectionLimit: Number(process.env.DB_CONNECTION_LIMIT) || 10,
  },
  auth: {
    // Long random string. Generate with: node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
    jwtSecret: required('JWT_SECRET', 'dev-only-insecure-secret-change-me'),
    cookieName: 'px_session',
    sessionDays: Number(process.env.SESSION_DAYS) || 7,
  },
  admin: {
    loginId: (process.env.ADMIN_LOGIN_ID || 'ProjectXSA').trim().toUpperCase(),
    name: process.env.ADMIN_NAME || 'Platform Administrator',
    // Only used to create the admin when the database has none yet
    password: process.env.ADMIN_PASSWORD ?? '',
  },
};

if (isProduction && process.env.JWT_SECRET && process.env.JWT_SECRET.length < 32) {
  configErrors.push('JWT_SECRET must be at least 32 characters long.');
}
