import type { PoolConfig } from 'pg';

export interface ParsedPostgresUrl {
  host: string;
  port: number;
  user: string;
  password: string;
  database: string;
  sslMode?: string;
}

function safeDecodeComponent(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

/**
 * Parses a PostgreSQL connection URI safely, including passwords containing
 * unencoded `@` or `%` characters (for example `pass@123`).
 */
export function parsePostgresUrl(rawUrl: string): ParsedPostgresUrl {
  const trimmed = rawUrl.trim();
  const protocolMatch = trimmed.match(/^postgres(?:ql)?:\/\//i);
  if (!protocolMatch) {
    throw new Error('Invalid PostgreSQL connection URL: must start with postgres:// or postgresql://');
  }

  const withoutProtocol = trimmed.slice(protocolMatch[0].length);
  const lastAt = withoutProtocol.lastIndexOf('@');

  let user = '';
  let password = '';
  let hostAndPath = withoutProtocol;

  if (lastAt !== -1) {
    const userInfo = withoutProtocol.slice(0, lastAt);
    hostAndPath = withoutProtocol.slice(lastAt + 1);
    const firstColon = userInfo.indexOf(':');
    if (firstColon !== -1) {
      user = safeDecodeComponent(userInfo.slice(0, firstColon));
      password = safeDecodeComponent(userInfo.slice(firstColon + 1));
    } else {
      user = safeDecodeComponent(userInfo);
    }
  }

  const parsed = new URL(`postgresql://${hostAndPath}`);
  const host = parsed.hostname;
  const port = parsed.port ? Number.parseInt(parsed.port, 10) : 5432;
  const database = parsed.pathname.replace(/^\/+/, '') || 'postgres';
  const sslMode = parsed.searchParams.get('sslmode') || undefined;

  if (!host) {
    throw new Error('Invalid PostgreSQL connection URL: missing host');
  }

  return {
    host,
    port: Number.isFinite(port) && port > 0 ? port : 5432,
    user,
    password,
    database,
    sslMode,
  };
}

export function shouldUseTlsForHost(host: string, sslMode?: string): boolean {
  if (sslMode === 'disable') return false;
  if (sslMode === 'require' || sslMode === 'verify-ca' || sslMode === 'verify-full') {
    return true;
  }
  const normalized = host.trim().toLowerCase();
  if (!normalized || normalized.startsWith('/')) return false;
  if (normalized === 'localhost' || normalized === '127.0.0.1' || normalized === '::1') {
    return false;
  }
  return true;
}

export function getPostgresPoolConfig(
  env: Record<string, string | undefined> = process.env
): PoolConfig {
  const databaseUrl = env.DATABASE_URL?.trim();
  if (databaseUrl) {
    const parsed = parsePostgresUrl(databaseUrl);
    const useTls = shouldUseTlsForHost(parsed.host, parsed.sslMode);
    return {
      host: parsed.host,
      port: parsed.port,
      user: parsed.user,
      password: parsed.password,
      database: parsed.database,
      ssl: useTls ? { rejectUnauthorized: false } : false,
      max: 10,
      connectionTimeoutMillis: 15000,
    };
  }

  return {
    host: env.SQL_HOST,
    user: env.SQL_USER,
    password: env.SQL_PASSWORD,
    database: env.SQL_DB_NAME,
    max: 10,
    connectionTimeoutMillis: 15000,
  };
}

export function getDrizzleKitCredentials(
  env: Record<string, string | undefined> = process.env
) {
  const databaseUrl = env.DATABASE_URL?.trim();
  if (databaseUrl) {
    const parsed = parsePostgresUrl(databaseUrl);
    const useTls = shouldUseTlsForHost(parsed.host, parsed.sslMode);
    return {
      host: parsed.host,
      port: parsed.port,
      user: parsed.user,
      password: parsed.password,
      database: parsed.database,
      ssl: useTls ? { rejectUnauthorized: false } : (false as const),
    };
  }

  const sqlHost = env.SQL_HOST;
  const sqlDbName = env.SQL_DB_NAME;
  const user = env.SQL_ADMIN_USER || env.SQL_USER;
  const password = env.SQL_ADMIN_PASSWORD || env.SQL_PASSWORD;

  if (!sqlHost || !sqlDbName || !user || !password) {
    throw new Error(
      'Database credentials missing: set DATABASE_URL (recommended for Supabase/Postgres) or SQL_HOST, SQL_DB_NAME, SQL_ADMIN_USER, SQL_ADMIN_PASSWORD.'
    );
  }

  return {
    host: sqlHost,
    user,
    password,
    database: sqlDbName,
    ssl: false as const,
  };
}
