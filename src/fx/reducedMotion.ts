import { useEffect, useSyncExternalStore } from 'react';
import { getFxSettings, useFxSettings } from './settings';

const QUERY = '(prefers-reduced-motion: reduce)';

function mql(): MediaQueryList | null {
  return typeof window !== 'undefined' && window.matchMedia ? window.matchMedia(QUERY) : null;
}

function osReduced(): boolean {
  return mql()?.matches ?? false;
}

function subscribeOs(fn: () => void): () => void {
  const m = mql();
  m?.addEventListener('change', fn);
  return () => m?.removeEventListener('change', fn);
}

/** Non-hook read for imperative code (fx.emit). In-app setting wins; null follows the OS. */
export function isReducedMotion(): boolean {
  return getFxSettings().reduceMotion ?? osReduced();
}

export function useReducedMotion(): boolean {
  const setting = useFxSettings().reduceMotion;
  const os = useSyncExternalStore(subscribeOs, osReduced, () => false);
  return setting ?? os;
}

/** Mount once at app root: mirrors the effective value to <html data-reduce-motion> for global CSS. */
export function ReduceMotionSync() {
  const reduced = useReducedMotion();
  useEffect(() => {
    document.documentElement.dataset.reduceMotion = reduced ? 'true' : 'false';
  }, [reduced]);
  return null;
}
