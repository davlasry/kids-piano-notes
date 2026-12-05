/// <reference types="vite-plugin-pwa/react" />
import { useRegisterSW } from 'virtual:pwa-register/react';

/** Paper toast at the bottom when a new service worker is waiting. Tapping it activates the update and reloads. */
export function UpdatePrompt() {
  const {
    needRefresh: [needRefresh],
    updateServiceWorker,
  } = useRegisterSW();
  if (!needRefresh) return null;
  return (
    <button
      type="button"
      className="ui-btn"
      onClick={() => void updateServiceWorker(true)}
      style={{
        position: 'absolute', left: 16, right: 16, bottom: 'calc(16px + env(safe-area-inset-bottom))', zIndex: 950, minHeight: 56,
        display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, border: 0, borderRadius: 18, background: '#FFFDF6',
        color: '#1F3B2A', fontSize: 17, fontWeight: 900, boxShadow: '0 4px 0 rgba(31,59,42,.18), 0 12px 22px rgba(31,59,42,.18)',
        animation: 'shell-fade-in .3s ease both',
      }}
    >
      <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M4 20 C4 10 10 4 20 4 C20 14 14 20 4 20 Z" fill="#8CC77A" />
        <path d="M4 20 L14 10" stroke="#2F6B45" strokeWidth={2.2} strokeLinecap="round" />
      </svg>
      New jungle ready! Tap to update
    </button>
  );
}
