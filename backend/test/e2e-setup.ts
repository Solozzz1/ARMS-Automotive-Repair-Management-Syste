import { existsSync, readFileSync } from 'fs';
import { join } from 'path';

const markerPath = join(__dirname, '..', '.e2e-sqlite-path');
if (existsSync(markerPath)) {
  process.env.SQLITE_PATH = readFileSync(markerPath, 'utf8').trim();
} else {
  process.env.SQLITE_PATH ??= join(process.cwd(), 'arms-e2e.sqlite');
}

process.env.ARMS_API_KEY ??= 'test-arms-key';
process.env.ARMS_ALLOW_HEADER_AUTH ??= 'true';
process.env.ARMS_JWT_SECRET ??= 'e2e-jwt-secret';
process.env.ARMS_SEED_DEV_USER ??= 'true';
process.env.ARMS_SEED_DEV_LOGIN_ID ??= 'e2e-user';
process.env.ARMS_SEED_DEV_PASSWORD ??= 'e2e-pass';
process.env.ARMS_SEED_DEV_ROLE ??= 'service_manager';
process.env.ARMS_SEED_DEV_BRANCH_ID ??= '1';
