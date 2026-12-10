import mysql, { type Pool, type PoolConnection, type RowDataPacket } from 'mysql2/promise';
import { config } from './config.js';

export const pool: Pool = mysql.createPool({
  host: config.db.host,
  port: config.db.port,
  user: config.db.user,
  password: config.db.password,
  database: config.db.name,
  waitForConnections: true,
  connectionLimit: config.db.connectionLimit,
  charset: 'utf8mb4',
  timezone: 'Z', // store and read DATETIME values as UTC
  dateStrings: false,
});

export type Row = RowDataPacket & Record<string, any>;

export async function query<T = Row>(sql: string, params: unknown[] = []): Promise<T[]> {
  const [rows] = await pool.query<Row[]>(sql, params);
  return rows as unknown as T[];
}

export async function queryOne<T = Row>(sql: string, params: unknown[] = []): Promise<T | undefined> {
  const rows = await query<T>(sql, params);
  return rows[0];
}

export async function execute(sql: string, params: unknown[] = []) {
  const [result] = await pool.execute(sql, params as any[]);
  return result as mysql.ResultSetHeader;
}

/** Run several statements atomically. */
export async function transaction<T>(fn: (conn: PoolConnection) => Promise<T>): Promise<T> {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const result = await fn(conn);
    await conn.commit();
    return result;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

/**
 * MySQL returns JSON columns as objects; MariaDB (Hostinger) returns them as
 * strings. Accept either.
 */
export function parseJson<T>(value: unknown, fallback: T): T {
  if (value === null || value === undefined) return fallback;
  if (typeof value === 'string') {
    try {
      return JSON.parse(value) as T;
    } catch {
      return fallback;
    }
  }
  return value as T;
}

export const toJson = (value: unknown) => (value === undefined ? null : JSON.stringify(value));
