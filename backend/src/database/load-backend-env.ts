import { config } from 'dotenv';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Load env the same way as Nest `ConfigModule` (`envFilePath` order in app.module):
 * repo root `.env` first, then `backend/.env` overrides — backend wins on duplicate keys.
 */
export function loadBackendEnvFiles(backendRoot: string): void {
  const rootEnv = join(backendRoot, '..', '.env');
  const backendEnv = join(backendRoot, '.env');
  if (existsSync(rootEnv)) {
    config({ path: rootEnv });
  }
  if (existsSync(backendEnv)) {
    config({ path: backendEnv, override: true });
  }
}
