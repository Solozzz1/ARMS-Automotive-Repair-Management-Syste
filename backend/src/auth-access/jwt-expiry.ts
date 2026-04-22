/** Parses values like 8h, 15m, 3600s, 1d into seconds for JWT signOptions / metadata. */
export function jwtExpiryToSeconds(raw: string): number {
  const m = /^(\d+)(s|m|h|d)$/i.exec(raw.trim());
  if (!m) return 28800;
  const n = parseInt(m[1], 10);
  const u = m[2].toLowerCase();
  if (u === 's') return n;
  if (u === 'm') return n * 60;
  if (u === 'h') return n * 3600;
  if (u === 'd') return n * 86400;
  return 28800;
}
