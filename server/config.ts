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

export const config = {
  isProduction,
  // Hosts (Hostinger included) assign the port through PORT; 3000 is their expected fallback
  port: Number(process.env.PORT) || 3000,
  db: {
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 3306,
    user: required('DB_USER', 'root'),
    password: process.env.DB_PASSWORD ?? '',
    name: required('DB_NAME', 'projectx'),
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
