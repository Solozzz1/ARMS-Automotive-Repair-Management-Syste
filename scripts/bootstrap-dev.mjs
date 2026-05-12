/**
 * First-time (or fresh clone) development setup:
 * - Copy `.env.example` → `.env` where missing (backend, frontend, repo root).
 * - Run SQLite migrations in `backend/`.
 *
 * Safe to re-run: existing `.env` files are never overwritten.
 *
 * Migrations are invoked with `node …/ts-node/dist/bin.js` (not `npm run`) so Windows does
 * not inherit npm's extra libuv teardown quirks. If the child still exits abnormally after
 * printing a success line, we treat that as success on Windows only (sql.js quirk).
 */
import { copyFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

function copyIfMissing(relExample, relTarget) {
  const example = join(root, relExample);
  const target = join(root, relTarget);
  if (!existsSync(example)) {
    console.warn(`skip: missing example file ${relExample}`);
    return;
  }
  if (existsSync(target)) {
    console.log(`keep existing: ${relTarget}`);
    return;
  }
  copyFileSync(example, target);
  console.log(`created ${relTarget} from ${relExample}`);
}

/**
 * Resolve ts-node CLI entry from backend's node_modules (no npm subprocess).
 */
function resolveTsNodeBin(backendDir) {
  const req = createRequire(join(backendDir, 'package.json'));
  try {
    return req.resolve('ts-node/dist/bin.js');
  } catch {
    try {
      return req.resolve('ts-node/dist/bin.cjs');
    } catch {
      return null;
    }
  }
}

function runBackendMigrations() {
  const backendDir = join(root, 'backend');
  const tsNodeBin = resolveTsNodeBin(backendDir);
  if (!tsNodeBin || !existsSync(tsNodeBin)) {
    console.error(
      `Cannot find ts-node in backend/node_modules. Run:\n  npm ci --prefix backend\n`,
    );
    process.exit(1);
  }

  const args = [
    tsNodeBin,
    '--project',
    'tsconfig.scripts.json',
    'scripts/run-migrations.ts',
  ];

  const r = spawnSync(process.execPath, args, {
    cwd: backendDir,
    encoding: 'utf-8',
    env: { ...process.env },
    stdio: ['inherit', 'pipe', 'pipe'],
  });

  const stdout = r.stdout ?? '';
  const stderr = r.stderr ?? '';
  if (stdout) process.stdout.write(stdout);
  if (stderr) process.stderr.write(stderr);

  if (r.error) {
    throw r.error;
  }

  if (r.status === 0) {
    return;
  }

  const combined = `${stdout}\n${stderr}`;
  const successLine =
    /No migrations are pending|Migrations applied\./m.test(combined);
  const hardFailure =
    /QueryFailedError|Migration .* failed|Unable to|ECONNREFUSED/i.test(combined);

  if (
    process.platform === 'win32' &&
    successLine &&
    !hardFailure
  ) {
    console.warn(
      `\nNote: migration runner exited with code ${r.status} after success output (known Windows + sql.js teardown issue). Continuing bootstrap.\n`,
    );
    return;
  }

  throw new Error(
    `migration:run failed (exit ${r.status}, signal ${r.signal ?? 'none'})`,
  );
}

console.log('ARMS dev bootstrap — env files (only if missing)\n');

copyIfMissing('backend/.env.example', 'backend/.env');
copyIfMissing('frontend/.env.example', 'frontend/.env');
copyIfMissing('.env.example', '.env');

console.log('\nRunning backend migrations (sql.js / SQLite)...\n');
runBackendMigrations();

console.log(
  '\nBootstrap complete. Next steps:\n' +
    '  • Set ARMS_SUPER_ADMIN_PASSWORD in backend/.env → npm run ensure-super-admin (platform system_supervisor).\n' +
    '  • Optional: ARMS_BRANCH_ADMIN_PASSWORD → npm run ensure-branch-admin (branch admin role).\n' +
    '  • Optional SPA chrome: see frontend/.env.example (VITE_SHOW_MODULE_ROADMAP, VITE_SHOW_API_STATUS).\n' +
    '  • Start stack: npm run dev',
);
