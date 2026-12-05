/** navigator.vibrate exists on Android Chrome only; iOS Safari has none, so this is a silent no-op there. */
export function vibrate(pattern: number | number[], enabled: boolean): void {
  if (!enabled) return;
  try {
    const nav = typeof navigator === 'undefined' ? undefined : navigator;
    if (nav && typeof nav.vibrate === 'function') nav.vibrate(pattern);
  } catch {
    // some browsers throw when called without user activation
  }
}
