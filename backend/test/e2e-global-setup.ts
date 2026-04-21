import { execSync } from 'child_process';
import { existsSync, unlinkSync } from 'fs';
import { join } from 'path';

export default function globalSetup(): void {
  const dbPath =
    process.env.SQLITE_PATH ?? join(process.cwd(), 'arms-e2e.sqlite');
  process.env.SQLITE_PATH = dbPath;
  if (existsSync(dbPath)) {
    unlinkSync(dbPath);
  }
  execSync('npx typeorm-ts-node-commonjs -d src/data-source.ts migration:run', {
    cwd: join(__dirname, '..'),
    stdio: 'inherit',
    env: { ...process.env, SQLITE_PATH: dbPath },
  });
}
