import { useEffect, useState } from 'react';
import type { DayKey } from '../data/shuttles';

// December in New York is always EST (UTC-5), so a fixed offset is exact for this weekend.
const NY_OFFSET_MIN = 5 * 60;
export const DAY_DATE: Record<DayKey, number> = { friday: 4, saturday: 5 };

/** Absolute epoch ms for a NY wall-clock time on a wedding day (minutes after midnight). */
export function abs(day: DayKey, minutes: number): number {
  return Date.UTC(2026, 11, DAY_DATE[day], 0, 0) + (minutes + NY_OFFSET_MIN) * 60000;
}

/** Parse "2026-12-05T11:50" as NY wall-clock time. */
export function parseNY(s: string): number | null {
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{1,2}):(\d{2}))?$/);
  if (!m) return null;
  return Date.UTC(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0)) + NY_OFFSET_MIN * 60000;
}

let override: number | null = null;
let overrideSetAt = 0;
try {
  const q = new URLSearchParams(location.search).get('now');
  if (q) { override = parseNY(q); overrideSetAt = Date.now(); }
} catch { /* ignore */ }

/** Current time, honoring ?now=YYYY-MM-DDTHH:MM (NY time) for previews and tests. The override clock keeps ticking. */
export function nowMs(): number {
  return override != null ? override + (Date.now() - overrideSetAt) : Date.now();
}

/** NY wall-clock parts for an epoch ms. */
export function nyParts(ms: number) {
  const d = new Date(ms - NY_OFFSET_MIN * 60000);
  return { y: d.getUTCFullYear(), mo: d.getUTCMonth(), d: d.getUTCDate(), min: d.getUTCHours() * 60 + d.getUTCMinutes() };
}

/** Which wedding day it is in Hudson right now (null outside the weekend). */
export function weddingDay(ms: number): DayKey | null {
  const p = nyParts(ms);
  if (p.y === 2026 && p.mo === 11 && p.d === 4) return 'friday';
  if (p.y === 2026 && p.mo === 11 && p.d === 5) return 'saturday';
  if (p.y === 2026 && p.mo === 11 && p.d === 6 && p.min < 120) return 'saturday';
  return null;
}

export function useNow(intervalMs = 15000): number {
  const [t, setT] = useState(nowMs);
  useEffect(() => {
    const id = setInterval(() => setT(nowMs()), intervalMs);
    const vis = () => setT(nowMs());
    document.addEventListener('visibilitychange', vis);
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', vis); };
  }, [intervalMs]);
  return t;
}

export function untilText(ms: number): string {
  const m = Math.round(ms / 60000);
  if (m <= 0) return 'now';
  if (m < 60) return `in ${m} min`;
  const h = Math.floor(m / 60), r = m % 60;
  if (h < 24) return r ? `in ${h} hr ${r} min` : `in ${h} hr`;
  const d = Math.round(h / 24);
  return d === 1 ? 'tomorrow' : `in ${d} days`;
}
