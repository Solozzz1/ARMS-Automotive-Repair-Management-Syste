import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import react from '@vitejs/plugin-react'
import type { Plugin } from 'vite'
import { loadEnv } from 'vite'
import { defineConfig } from 'vitest/config'

const DEFAULT_API_ORIGIN = 'http://127.0.0.1:3000'

/**
 * When `VITE_DEV_PROXY_TARGET` is unset, use `PORT` from `backend/.env` so the
 * Vite proxy matches the Nest listen port without duplicating it in `frontend/.env`.
 */
function parsePortFromBackendDotEnv(): number | null {
  const cwd = process.cwd()
  const candidates = [join(cwd, '..', 'backend', '.env'), join(cwd, 'backend', '.env')]
  for (const filePath of candidates) {
    if (!existsSync(filePath)) continue
    let text: string
    try {
      text = readFileSync(filePath, 'utf8')
    } catch {
      continue
    }
    for (const rawLine of text.split(/\r?\n/)) {
      const line = rawLine.trim()
      if (!line || line.startsWith('#')) continue
      const m = /^PORT\s*=\s*(.+)$/.exec(line)
      if (!m) continue
      const value = m[1].trim().replace(/^["']|["']$/g, '')
      const n = Number.parseInt(value, 10)
      if (Number.isFinite(n) && n >= 1 && n <= 65535) return n
    }
  }
  return null
}

function resolveDevProxyTarget(mode: string): string {
  const env = loadEnv(mode, process.cwd(), '')
  const fromViteEnv = env.VITE_DEV_PROXY_TARGET?.trim()
  if (fromViteEnv) return fromViteEnv.replace(/\/$/, '')
  const fromProcess = process.env.VITE_DEV_PROXY_TARGET?.trim()
  if (fromProcess) return fromProcess.replace(/\/$/, '')
  const port = parsePortFromBackendDotEnv()
  if (port != null) return `http://127.0.0.1:${port}`
  return DEFAULT_API_ORIGIN
}

function armsApiHealthHintPlugin(proxyTarget: string): Plugin {
  let warned = false
  return {
    name: 'arms-api-health-hint',
    configureServer(server) {
      const httpServer = server.httpServer
      if (!httpServer) return
      httpServer.once('listening', () => {
        setTimeout(() => {
          if (warned) return
          const base = proxyTarget.replace(/\/$/, '')
          const url = `${base}/api/v1/health`
          const ctrl = new AbortController()
          const t = setTimeout(() => ctrl.abort(), 4000)
          fetch(url, { signal: ctrl.signal })
            .then((res) => {
              clearTimeout(t)
              if (!res.ok) throw new Error(String(res.status))
            })
            .catch(() => {
              clearTimeout(t)
              warned = true
              server.config.logger.warn(
                `\n[ARMS] API not reachable at ${proxyTarget}. Start the backend (from repo root: npm run dev) or align VITE_DEV_PROXY_TARGET with backend PORT.\n`,
              )
            })
        }, 800)
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const proxyTarget = resolveDevProxyTarget(mode)

  return {
    plugins: [react(), armsApiHealthHintPlugin(proxyTarget)],
    server: {
      proxy: {
        '/api': {
          target: proxyTarget,
          changeOrigin: true,
        },
      },
    },
    test: {
      environment: 'jsdom',
    },
  }
})
