import { useCallback, useEffect, useState } from 'react';

function read(key: string): string | null {
  try { return localStorage.getItem(key); } catch { return null; }
}
function write(key: string, v: string | null) {
  try { if (v == null) localStorage.removeItem(key); else localStorage.setItem(key, v); } catch { /* private mode */ }
}

const listeners = new Map<string, Set<(v: string | null) => void>>();

/** localStorage-backed state shared across components. */
export function useStored<T extends string>(key: string): [T | null, (v: T | null) => void] {
  const [v, setV] = useState<T | null>(() => read(key) as T | null);
  useEffect(() => {
    const set = listeners.get(key) ?? new Set();
    listeners.set(key, set);
    const fn = (nv: string | null) => setV(nv as T | null);
    set.add(fn);
    return () => { set.delete(fn); };
  }, [key]);
  const update = useCallback((nv: T | null) => {
    write(key, nv);
    listeners.get(key)?.forEach((f) => f(nv));
  }, [key]);
  return [v, update];
}
