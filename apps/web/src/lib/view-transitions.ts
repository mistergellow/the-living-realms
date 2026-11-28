/*
 * Request #101: page cross-fades (View Transitions) only where they are cheap.
 * On touch screens and with reduced motion they are off: on a slow phone the
 * browser shows a frozen snapshot until the next page is ready (up to 4 s,
 * then "Transition was aborted because of timeout"), which felt like a freeze.
 */
export const VIEW_TRANSITIONS: boolean = (() => {
  try {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return !(
      window.matchMedia('(pointer: coarse)').matches ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
  } catch {
    return false;
  }
})();
