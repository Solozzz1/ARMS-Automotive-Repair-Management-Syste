import type { INestApplication } from '@nestjs/common';

/** Starts the Nest HTTP server, reads the first complete NDJSON line, then aborts the response body. */
export async function readFirstNdjsonLine(
  app: INestApplication,
  pathAndQuery: string,
  headers: Record<string, string>,
): Promise<unknown> {
  await app.listen(0);
  const base = await app.getUrl();
  const ac = new AbortController();
  const res = await fetch(`${base}${pathAndQuery}`, {
    headers,
    signal: ac.signal,
  });
  if (!res.ok) {
    ac.abort();
    const t = await res.text();
    throw new Error(`NDJSON fetch failed ${res.status}: ${t}`);
  }
  const ct = res.headers.get('content-type') ?? '';
  if (!ct.toLowerCase().includes('ndjson')) {
    ac.abort();
    throw new Error(`Expected ndjson content-type, got ${ct}`);
  }
  const reader = res.body?.getReader();
  if (!reader) {
    ac.abort();
    throw new Error('No response body');
  }
  const dec = new TextDecoder();
  let buf = '';
  try {
    while (!ac.signal.aborted) {
      const { done, value } = await reader.read();
      if (done) break;
      buf += dec.decode(value, { stream: true });
      const lines = buf.split('\n');
      buf = lines.pop() ?? '';
      for (const line of lines) {
        const s = line.trim();
        if (!s) continue;
        const parsed = JSON.parse(s) as unknown;
        ac.abort();
        return parsed;
      }
    }
  } catch (e) {
    if (ac.signal.aborted) {
      /* parsed line returned or user aborted */
    } else {
      throw e;
    }
  }
  throw new Error('No NDJSON line received');
}
