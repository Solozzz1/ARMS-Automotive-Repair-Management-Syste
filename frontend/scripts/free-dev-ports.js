/**
 * Delegates to the canonical script in `backend/scripts` so you can free API
 * ports from the frontend directory without duplicating logic.
 */
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const backendScript = path.join(
  __dirname,
  '..',
  '..',
  'backend',
  'scripts',
  'free-dev-ports.js',
)

const result = spawnSync(
  process.execPath,
  [backendScript, ...process.argv.slice(2)],
  { stdio: 'inherit' },
)

process.exit(result.status === null ? 1 : result.status)
