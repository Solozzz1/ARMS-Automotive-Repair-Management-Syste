/**
 * Run pending TypeORM migrations against the configured sql.js SQLite file.
 *
 * Replaces `typeorm-ts-node-commonjs migration:run` for local/bootstrap use because on
 * Windows the TypeORM CLI process sometimes aborts after a successful run with a libuv
 * assertion (`UV_HANDLE_CLOSING`), which makes `execSync` treat the bootstrap as failed.
 *
 * Usage: `npm run migration:run` from `backend/` (see package.json).
 */
import 'reflect-metadata';
import dataSource from '../src/data-source';

async function safeDestroy(): Promise<void> {
  if (!dataSource.isInitialized) {
    return;
  }
  try {
    await dataSource.destroy();
  } catch {
    /* sql.js + Windows can hit libuv assertions if destroy races process exit */
  }
}

async function main(): Promise<void> {
  await dataSource.initialize();
  try {
    const pending = await dataSource.showMigrations();
    if (pending) {
      console.log('Applying pending database migrations…');
    }
    await dataSource.runMigrations();
    if (pending) {
      console.log('Migrations applied.');
    } else {
      console.log('No migrations are pending');
    }
  } finally {
    await safeDestroy();
  }
}

void main()
  .then(() => {
    process.exitCode = 0;
    /* Do not call process.exit(): on Windows, sql.js + forced exit can trigger libuv
     * assertions (UV_HANDLE_CLOSING) after migrations already completed. */
  })
  .catch((err: unknown) => {
    console.error(err instanceof Error ? err.message : err);
    process.exitCode = 1;
  });
