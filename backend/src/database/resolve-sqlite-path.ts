import { existsSync } from 'node:fs';
import { join } from 'path';

export function isAbsoluteSqlitePath(p: string): boolean {
  return p.startsWith('/') || /^[A-Za-z]:[\\/]/.test(p) || p.startsWith('\\\\');
}

/**
 * Directory containing `nest-cli.json` (backend package root). Compiled code may live
 * under `dist/` or `dist/src/`; this keeps `SQLITE_PATH` anchored to the same folder as
 * `npm run ensure-super-admin` / `ensure-branch-admin`.
 */
export function resolveBackendPackageRoot(dirname: string): string {
  let dir = dirname;
  for (let i = 0; i < 10; i++) {
    if (existsSync(join(dir, 'nest-cli.json'))) {
      return dir;
    }
    const parent = join(dir, '..');
    if (parent === dir) {
      break;
    }
    dir = parent;
  }
  return join(dirname, '..');
}

/**
 * Resolve the sql.js database file path consistently for Nest, TypeORM CLI, and
 * bootstrap scripts. Relative `SQLITE_PATH` values are anchored to the backend
 * package root (directory containing `package.json`), not `process.cwd()`, so
 * running the API from the monorepo root does not open a different file than
 * `npm run ensure-*` from `backend/`.
 */
export function resolveSqlitePathForBackend(
  configuredPath: string | undefined,
  nodeEnv: string,
  backendRoot: string,
): string {
  const raw = configuredPath?.trim();
  if (raw) {
    return isAbsoluteSqlitePath(raw) ? raw : join(backendRoot, raw);
  }
  return join(backendRoot, `arms.${nodeEnv}.sqlite`);
}
