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

function loadBackendEnvIntoProcess() {
  const req = createRequire(join(root, 'backend', 'package.json'));
  const { config } = req('dotenv');
  const rootEnv = join(root, '.env');
  const backendEnv = join(root, 'backend', '.env');
  if (existsSync(rootEnv)) config({ path: rootEnv });
  if (existsSync(backendEnv)) config({ path: backendEnv, override: true });
}

function passwordMeetsMin(envKey) {
  return (process.env[envKey] ?? '').trim().length >= 8;
}

function runEnsureScript(scriptFile, extraArgs = []) {
  const backendDir = join(root, 'backend');
  const tsNodeBin = resolveTsNodeBin(backendDir);
  if (!tsNodeBin) {
    console.warn(`skip ${scriptFile}: ts-node not found`);
    return false;
  }
  const args = [
    tsNodeBin,
    '--project',
    'tsconfig.scripts.json',
    `scripts/${scriptFile}`,
    ...extraArgs,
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
  return r.status === 0;
}

console.log('\nProvisioned dev accounts (when passwords are set in backend/.env)…\n');
loadBackendEnvIntoProcess();

const superPwOk = passwordMeetsMin('ARMS_SUPER_ADMIN_PASSWORD');
const branchPwOk = passwordMeetsMin('ARMS_BRANCH_ADMIN_PASSWORD');

if (superPwOk) {
  if (!runEnsureScript('ensure-super-admin.ts', ['--force'])) {
    console.warn('ensure-super-admin did not complete successfully.');
  }
} else {
  console.warn(
    'ARMS_SUPER_ADMIN_PASSWORD is not set (min 8 chars) in backend/.env — login id "super-admin" will not exist until you set it and run: npm run ensure-super-admin -- --force',
  );
}

if (branchPwOk) {
  if (!runEnsureScript('ensure-branch-admin.ts', ['--force'])) {
    console.warn('ensure-branch-admin did not complete successfully.');
  }
} else {
  console.log(
    'Optional: set ARMS_BRANCH_ADMIN_PASSWORD in backend/.env and re-run bootstrap or npm run ensure-branch-admin.',
  );
}

console.log(
  '\nBootstrap complete. Next steps:\n' +
    (superPwOk
      ? '  • Super admin: sign in with login id from ARMS_SUPER_ADMIN_LOGIN_ID (default super-admin).\n'
      : '  • Set ARMS_SUPER_ADMIN_PASSWORD in backend/.env → npm run ensure-super-admin -- --force\n') +
    (branchPwOk
      ? '  • Branch admin: sign in with ARMS_BRANCH_ADMIN_LOGIN_ID (default branch-admin).\n'
      : '  • Optional: ARMS_BRANCH_ADMIN_PASSWORD → npm run ensure-branch-admin\n') +
    '  • Smoke-test auth: npm run verify-auth\n' +
    '  • Start stack: npm run dev (from repo root)\n' +
    '  • Optional SPA chrome: frontend/.env.example (VITE_SHOW_API_STATUS, VITE_SHOW_MODULE_ROADMAP)',
);
