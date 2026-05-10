import 'reflect-metadata';
import { config } from 'dotenv';
import { existsSync } from 'node:fs';
import { DataSource } from 'typeorm';
import { join } from 'path';
import {
  resolveBackendPackageRoot,
  resolveSqlitePathForBackend,
} from './database/resolve-sqlite-path';

const envCandidates = [
  join(process.cwd(), '.env'),
  join(process.cwd(), '..', '.env'),
];
const envPath = envCandidates.find((p) => existsSync(p));
config(envPath ? { path: envPath } : undefined);

const nodeEnv = (process.env.NODE_ENV ?? 'development').toLowerCase();
const backendRoot = resolveBackendPackageRoot(__dirname);
const location = resolveSqlitePathForBackend(
  process.env.SQLITE_PATH,
  nodeEnv,
  backendRoot,
);
const enableQueryLogging = ['1', 'true', 'yes', 'on'].includes(
  (process.env.DB_LOGGING_ENABLED ?? '').trim().toLowerCase(),
);

export default new DataSource({
  type: 'sqljs',
  location,
  autoSave: true,
  synchronize: false,
  logging: enableQueryLogging,
  migrations: [join(__dirname, 'database', 'migrations', '*.{ts,js}')],
});
