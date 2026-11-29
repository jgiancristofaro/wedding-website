/** Decide whether this device should get the 3D book by default, or the lightweight card view. */
export function canRunBook(): boolean {
  try {
    if (new URLSearchParams(location.search).has('lite')) return false;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
    const nav = navigator as Navigator & { connection?: { saveData?: boolean }; deviceMemory?: number };
    if (nav.connection?.saveData) return false;
    if (nav.hardwareConcurrency && nav.hardwareConcurrency <= 2) return false;
    if (nav.deviceMemory && nav.deviceMemory <= 2) return false;
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl');
    if (!gl) return false;
    return true;
  } catch {
    return false;
  }
}
