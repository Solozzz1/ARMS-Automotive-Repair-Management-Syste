import { execSync } from 'child_process';
import { randomUUID } from 'crypto';
import { writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';

const markerPath = join(__dirname, '..', '.e2e-sqlite-path');

export default function globalSetup(): void {
  const dbPath = join(tmpdir(), `arms-e2e-${randomUUID()}.sqlite`);
  writeFileSync(markerPath, dbPath, 'utf8');
  execSync('npx typeorm-ts-node-commonjs -d src/data-source.ts migration:run', {
    cwd: join(__dirname, '..'),
    stdio: 'inherit',
    env: { ...process.env, SQLITE_PATH: dbPath },
  });
}
