'use strict';

/**
 * Stops processes listening on the given TCP ports so the Nest API can bind
 * to PORT (default 3000) and the Vite dev proxy stays aligned.
 *
 * Usage: node ./scripts/free-dev-ports.js [port ...]
 * Default ports: 3000 3001
 */

const { execSync } = require('child_process');

const defaultPorts = [3000, 3001];

function parsePorts() {
  const fromArgv = process.argv
    .slice(2)
    .map((s) => parseInt(s, 10))
    .filter((n) => Number.isFinite(n) && n > 0 && n < 65536);
  return fromArgv.length ? fromArgv : defaultPorts;
}

/** @param {number[]} ports */
function pidsListeningWindows(ports) {
  const out = execSync('netstat -ano', { encoding: 'utf8' });
  const pids = new Set();
  for (const line of out.split(/\r?\n/)) {
    if (!line.includes('LISTENING')) continue;
    const parts = line.trim().split(/\s+/);
    if (parts.length < 5) continue;
    const local = parts[1];
    const m = local.match(/:(\d+)$/);
    if (!m) continue;
    const port = parseInt(m[1], 10);
    if (!ports.includes(port)) continue;
    const pid = parseInt(parts[parts.length - 1], 10);
    if (Number.isFinite(pid) && pid > 0) pids.add(pid);
  }
  return [...pids];
}

/** @param {number[]} ports */
function pidsListeningUnix(ports) {
  const pids = new Set();
  for (const port of ports) {
    try {
      const out = execSync(`lsof -tiTCP:${port} -sTCP:LISTEN`, {
        encoding: 'utf8',
        stdio: ['pipe', 'pipe', 'pipe'],
      });
      for (const line of out.split(/\r?\n/)) {
        const pid = parseInt(line.trim(), 10);
        if (Number.isFinite(pid) && pid > 0) pids.add(pid);
      }
    } catch {
      /* no listener or lsof error */
    }
  }
  return [...pids];
}

/** @param {number[]} pids */
function killPids(pids) {
  for (const pid of pids) {
    if (pid === process.pid) continue;
    try {
      process.kill(pid, 'SIGKILL');
      // eslint-disable-next-line no-console
      console.log(`Stopped process ${pid}.`);
    } catch (e) {
      // eslint-disable-next-line no-console
      console.warn(`Could not stop PID ${pid}: ${/** @type {Error} */ (e).message}`);
    }
  }
}

function main() {
  const ports = parsePorts();
  const pids =
    process.platform === 'win32'
      ? pidsListeningWindows(ports)
      : pidsListeningUnix(ports);

  if (pids.length === 0) {
    // eslint-disable-next-line no-console
    console.log(`No LISTENING processes on port(s): ${ports.join(', ')}.`);
    return;
  }

  // eslint-disable-next-line no-console
  console.log(`Freeing port(s) ${ports.join(', ')} — stopping PID(s): ${pids.join(', ')}`);
  killPids(pids);
}

main();
