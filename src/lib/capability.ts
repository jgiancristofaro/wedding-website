/** Can this browser draw the 3D book at all? (Only a missing WebGL hides the Storybook option.) */
export function hasWebGL(): boolean {
  try {
    if (new URLSearchParams(location.search).has('lite')) return false;
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

/**
 * Should we *start* on the schedule instead of the book? The guest can still switch to the book.
 * Note: hardware hints like navigator.hardwareConcurrency are deliberately not used; iPhone Safari
 * under-reports them for privacy, which wrongly hid the book on capable phones.
 */
export function preferSchedule(): boolean {
  try {
    if (new URLSearchParams(location.search).has('book')) return false;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return true;
    const nav = navigator as Navigator & { connection?: { saveData?: boolean } };
    return !!nav.connection?.saveData;
  } catch {
    return false;
  }
}
