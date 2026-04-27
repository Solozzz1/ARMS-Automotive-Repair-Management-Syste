/**
 * First-time (or fresh clone) development setup:
 * - Copy `.env.example` → `.env` where missing (backend, frontend, repo root).
 * - Run SQLite migrations in `backend/`.
 *
 * Safe to re-run: existing `.env` files are never overwritten.
 */
import { copyFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execSync } from 'node:child_process';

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

console.log('ARMS dev bootstrap — env files (only if missing)\n');

copyIfMissing('backend/.env.example', 'backend/.env');
copyIfMissing('frontend/.env.example', 'frontend/.env');
copyIfMissing('.env.example', '.env');

console.log('\nRunning backend migrations (sql.js / SQLite)...\n');
execSync('npm run migration:run', {
  cwd: join(root, 'backend'),
  stdio: 'inherit',
  env: { ...process.env },
  shell: true,
});

console.log(
  '\nBootstrap complete. Set ARMS_SUPER_ADMIN_PASSWORD in backend/.env, run npm run ensure-super-admin, then start the stack: npm run dev',
);
