import { defineConfig } from 'drizzle-kit';
import * as dotenv from 'dotenv';
import { getDrizzleKitCredentials } from './connection';

dotenv.config();

export default defineConfig({
  schema: './src/db/schema.ts',
  out: './drizzle',
  dialect: 'postgresql',
  schemaFilter: ['public'],
  dbCredentials: getDrizzleKitCredentials(),
  verbose: true,
});
