/**
 * E2E bootstrap: apply migrations to a temp SQLite DB, then run Jest with env
 * that matches former test/e2e-setup (avoids Jest 30 setupFiles path bugs on Windows).
 */
const { spawnSync } = require('child_process');
const { readFileSync, existsSync } = require('fs');
const { join } = require('path');

require('ts-node/register');

function runMigrationsSetup() {
  const setup = require('./e2e-global-setup.ts').default;
  if (typeof setup === 'function') {
    setup();
  }
}

function buildE2eEnv() {
  const backendRoot = join(__dirname, '..');
  const markerPath = join(backendRoot, '.e2e-sqlite-path');
  const sqlitePath = existsSync(markerPath)
    ? readFileSync(markerPath, 'utf8').trim()
    : join(process.cwd(), 'arms-e2e.sqlite');

  const prevNodeOpts = process.env.NODE_OPTIONS ?? '';
  const reflectHook = '-r reflect-metadata';
  const nodeOptions = prevNodeOpts.includes('reflect-metadata')
    ? prevNodeOpts
    : prevNodeOpts
      ? `${prevNodeOpts} ${reflectHook}`
      : reflectHook;

  return {
    ...process.env,
    NODE_OPTIONS: nodeOptions,
    SQLITE_PATH: sqlitePath,
    ARMS_API_KEY: process.env.ARMS_API_KEY ?? 'test-arms-key',
    ARMS_ALLOW_HEADER_AUTH: process.env.ARMS_ALLOW_HEADER_AUTH ?? 'true',
    ARMS_JWT_SECRET: process.env.ARMS_JWT_SECRET ?? 'e2e-jwt-secret',
    ARMS_SEED_DEV_USER: process.env.ARMS_SEED_DEV_USER ?? 'true',
    ARMS_SEED_DEV_LOGIN_ID: process.env.ARMS_SEED_DEV_LOGIN_ID ?? 'e2e-user',
    ARMS_SEED_DEV_PASSWORD: process.env.ARMS_SEED_DEV_PASSWORD ?? 'e2e-pass',
    ARMS_SEED_DEV_ROLE: process.env.ARMS_SEED_DEV_ROLE ?? 'service_manager',
    ARMS_SEED_DEV_BRANCH_ID: process.env.ARMS_SEED_DEV_BRANCH_ID ?? '1',
  };
}

function main() {
  runMigrationsSetup();
  const env = buildE2eEnv();
  const backendRoot = join(__dirname, '..');
  const jestBin = join(backendRoot, 'node_modules', 'jest', 'bin', 'jest.js');
  const configPath = join(__dirname, 'jest-e2e.config.cjs');
  const extraArgs = process.argv.slice(2);

  const result = spawnSync(
    process.execPath,
    [jestBin, '--config', configPath, ...extraArgs],
    {
      env,
      cwd: backendRoot,
      stdio: 'inherit',
    },
  );

  if (result.error) {
    console.error(result.error);
    process.exit(1);
  }
  process.exit(result.status === null ? 1 : result.status);
}

main();
