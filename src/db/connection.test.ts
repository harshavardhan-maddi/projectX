import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getDrizzleKitCredentials,
  getPostgresPoolConfig,
  parsePostgresUrl,
  shouldUseTlsForHost,
} from './connection';

test('parsePostgresUrl handles Supabase pooler URI with unencoded @ in password', () => {
  const parsed = parsePostgresUrl(
    'postgresql://postgres.exampleproject:TestPass@L3@aws-1-ap-southeast-2.pooler.supabase.com:6543/postgres'
  );
  assert.equal(parsed.user, 'postgres.exampleproject');
  assert.equal(parsed.password, 'TestPass@L3');
  assert.equal(parsed.host, 'aws-1-ap-southeast-2.pooler.supabase.com');
  assert.equal(parsed.port, 6543);
  assert.equal(parsed.database, 'postgres');
});

test('parsePostgresUrl handles URL-encoded password and query params', () => {
  const parsed = parsePostgresUrl(
    'postgresql://postgres.ref:pass%40word%231@db.example.supabase.co:5432/postgres?sslmode=require'
  );
  assert.equal(parsed.user, 'postgres.ref');
  assert.equal(parsed.password, 'pass@word#1');
  assert.equal(parsed.host, 'db.example.supabase.co');
  assert.equal(parsed.port, 5432);
  assert.equal(parsed.database, 'postgres');
  assert.equal(parsed.sslMode, 'require');
});

test('shouldUseTlsForHost enables TLS for remote hosts and disables for localhost/sockets', () => {
  assert.equal(shouldUseTlsForHost('aws-1-ap-southeast-2.pooler.supabase.com'), true);
  assert.equal(shouldUseTlsForHost('localhost'), false);
  assert.equal(shouldUseTlsForHost('127.0.0.1'), false);
  assert.equal(shouldUseTlsForHost('/app/cloudsql/instance'), false);
  assert.equal(shouldUseTlsForHost('aws-1-ap-southeast-2.pooler.supabase.com', 'disable'), false);
});

test('getPostgresPoolConfig prefers DATABASE_URL over Cloud SQL env vars', () => {
  const config = getPostgresPoolConfig({
    DATABASE_URL: 'postgresql://postgres.ref:secret%401@aws-1-ap-southeast-2.pooler.supabase.com:6543/postgres',
    SQL_HOST: '/app/cloudsql/ignored',
    SQL_USER: 'ignored',
    SQL_PASSWORD: 'ignored',
    SQL_DB_NAME: 'ignored',
  });
  assert.equal(config.host, 'aws-1-ap-southeast-2.pooler.supabase.com');
  assert.equal(config.port, 6543);
  assert.equal(config.user, 'postgres.ref');
  assert.equal(config.password, 'secret@1');
  assert.equal(config.database, 'postgres');
  assert.deepEqual(config.ssl, { rejectUnauthorized: false });
});

test('getDrizzleKitCredentials supports DATABASE_URL and Cloud SQL fallback', () => {
  const supa = getDrizzleKitCredentials({
    DATABASE_URL: 'postgresql://postgres.ref:secret@db.supabase.co:5432/postgres',
  });
  assert.equal(supa.host, 'db.supabase.co');
  assert.deepEqual(supa.ssl, { rejectUnauthorized: false });

  const local = getDrizzleKitCredentials({
    SQL_HOST: '/app/cloudsql/inst',
    SQL_DB_NAME: 'appdb',
    SQL_ADMIN_USER: 'postgres',
    SQL_ADMIN_PASSWORD: 'pw',
  });
  assert.equal(local.host, '/app/cloudsql/inst');
  assert.equal(local.ssl, false);
});
