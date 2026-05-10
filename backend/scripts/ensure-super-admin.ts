/**
 * Ensures a platform super-admin (`system_supervisor`) exists in `arms_users`.
 * That role can manage all staff accounts via POST/PATCH /api/v1/auth-access/admin/users (org-wide).
 *
 * Usage (from anywhere): `npm run ensure-super-admin` (root) or `cd backend && npm run ensure-super-admin`
 *
 * Paths are resolved from the **backend package directory** (not `process.cwd()`), so running
 * from the monorepo root still opens the same SQLite file as Nest.
 *
 * If the database has no schema yet, pending migrations are applied automatically.
 *
 * Optional: `ARMS_SUPER_ADMIN_PASSWORD_RESET_EMAIL` sets `password_reset_email` on create;
 * with `--force`, updates it when the variable is non-empty.
 */
import 'reflect-metadata';
import { config } from 'dotenv';
import * as bcrypt from 'bcrypt';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { DataSource } from 'typeorm';
import { ArmsUserEntity } from '../src/auth-access/entities/arms-user.entity';
import {
  resolveBackendPackageRoot,
  resolveSqlitePathForBackend,
} from '../src/database/resolve-sqlite-path';

const backendRoot = resolveBackendPackageRoot(__dirname);

const envCandidates = [
  join(backendRoot, '.env'),
  join(backendRoot, '..', '.env'),
];
const envPath = envCandidates.find((p) => existsSync(p));
config(envPath ? { path: envPath } : undefined);

const force = process.argv.includes('--force');

function resolveSqlitePath(): string {
  const env = (process.env.NODE_ENV ?? 'development').toLowerCase();
  return resolveSqlitePathForBackend(process.env.SQLITE_PATH, env, backendRoot);
}

function parseBranchId(): number {
  const raw = process.env.ARMS_SUPER_ADMIN_BRANCH_ID ?? '1';
  const n = Number.parseInt(raw, 10);
  if (!Number.isFinite(n) || n < 1) {
    throw new Error('ARMS_SUPER_ADMIN_BRANCH_ID must be a positive integer.');
  }
  return n;
}

async function safeDestroy(ds: DataSource): Promise<void> {
  if (!ds.isInitialized) {
    return;
  }
  try {
    await ds.destroy();
  } catch {
    /* sql.js + Windows can hit libuv assertions if destroy runs after a driver error */
  }
}

async function main(): Promise<void> {
  const loginId = (
    process.env.ARMS_SUPER_ADMIN_LOGIN_ID ?? 'super-admin'
  ).trim();
  if (!loginId) {
    throw new Error('ARMS_SUPER_ADMIN_LOGIN_ID must be non-empty when set.');
  }

  const password = process.env.ARMS_SUPER_ADMIN_PASSWORD?.trim();
  if (!password || password.length < 8) {
    throw new Error(
      'Set ARMS_SUPER_ADMIN_PASSWORD in backend/.env (or env) — minimum 8 characters.',
    );
  }

  const passwordResetEmail =
    process.env.ARMS_SUPER_ADMIN_PASSWORD_RESET_EMAIL?.trim() || null;

  const branchId = parseBranchId();
  const location = resolveSqlitePath();

  const ds = new DataSource({
    type: 'sqljs',
    location,
    autoSave: true,
    synchronize: false,
    logging: false,
    entities: [ArmsUserEntity],
    migrations: [
      join(backendRoot, 'src', 'database', 'migrations', '*.{ts,js}'),
    ],
  });

  await ds.initialize();
  try {
    const pending = await ds.showMigrations();
    if (pending) {
      console.log('Applying pending database migrations…');
    }
    await ds.runMigrations();

    const rows = await ds.query<Array<{ cnt: number | string }>>(
      'SELECT COUNT(*) as cnt FROM branches WHERE id = ?',
      [branchId],
    );
    const cntRaw = rows[0]?.cnt;
    const cnt =
      typeof cntRaw === 'number' ? cntRaw : parseInt(String(cntRaw ?? '0'), 10);
    if (!Number.isFinite(cnt) || cnt < 1) {
      throw new Error(
        `No branch with id=${branchId}. Set ARMS_SUPER_ADMIN_BRANCH_ID to an existing branch (HQ is usually 1).`,
      );
    }

    const repo = ds.getRepository(ArmsUserEntity);
    const existing = await repo.findOne({ where: { loginId } });
    const passwordHash = await bcrypt.hash(password, 10);

    if (existing) {
      if (!force) {
        console.log(
          `User "${loginId}" already exists. Run with --force to reset password and enforce role system_supervisor + active.`,
        );
        return;
      }
      existing.passwordHash = passwordHash;
      existing.role = 'system_supervisor';
      existing.branchId = branchId;
      existing.active = true;
      if (passwordResetEmail !== null) {
        existing.passwordResetEmail = passwordResetEmail;
      }
      await repo.save(existing);

      console.log(
        `Updated super admin "${loginId}" (system_supervisor, branch ${branchId}).`,
      );
    } else {
      await repo.save(
        repo.create({
          loginId,
          passwordHash,
          role: 'system_supervisor',
          branchId,
          active: true,
          passwordResetEmail,
        }),
      );

      console.log(
        `Created super admin "${loginId}" (system_supervisor, branch ${branchId}).`,
      );
    }
  } finally {
    await safeDestroy(ds);
  }
}

void main().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : err);
  process.exitCode = 1;
});
