import { existsSync, readFileSync } from 'fs';
import { join } from 'path';

const markerPath = join(__dirname, '..', '.e2e-sqlite-path');
if (existsSync(markerPath)) {
  process.env.SQLITE_PATH = readFileSync(markerPath, 'utf8').trim();
} else {
  process.env.SQLITE_PATH ??= join(process.cwd(), 'arms-e2e.sqlite');
}

process.env.ARMS_API_KEY ??= 'test-arms-key';
