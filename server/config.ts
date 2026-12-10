import 'dotenv/config';

const isProduction = process.env.NODE_ENV === 'production';

function required(name: string, devFallback?: string): string {
  const value = process.env[name];
  if (value) return value;
  if (!isProduction && devFallback !== undefined) return devFallback;
  throw new Error(`Missing required environment variable: ${name}`);
}

export const config = {
  isProduction,
  port: Number(process.env.PORT) || 4000,
  db: {
    host: process.env.DB_HOST || '127.0.0.1',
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
};

if (isProduction && config.auth.jwtSecret.length < 32) {
  throw new Error('JWT_SECRET must be at least 32 characters in production.');
}
