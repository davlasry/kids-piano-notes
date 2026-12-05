import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useFx } from '../fx';
import { useNav } from '../state/nav';
import { useGameStore } from '../state/store';
import type { Settings } from '../state/types';
import { Card, CtaButton, IconButton, PillButton, PillToggle, Stage } from '../ui';
import { LANG_FLAG, LANG_NAME, LANGS, solfegeName, t } from '../i18n';
import './screens.css';

export const GATE_HOLD_MS = 3000;

type OnOff = 'on' | 'off';
type Motion = 'os' | 'on' | 'off';
const onOffOptions = () => [
  { value: 'on' as const, label: t('set.on') },
  { value: 'off' as const, label: t('set.off') },
];

export function SettingsScreen() {
  const go = useNav((s) => s.go);
  const [open, setOpen] = useState(false);
  return (
    <Stage gap={14} padding="clamp(16px, 6.2dvh, 52px) 16px clamp(14px, 2.8dvh, 24px)">
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <IconButton icon="back" ariaLabel={t('back.map')} onClick={() => go({ name: 'map' })} />
        <div style={{ fontSize: 26, fontWeight: 900 }}>{open ? t('set.title') : t('set.gateTitle')}</div>
      </div>
      {open ? <SettingsPanel /> : <ParentGate onPass={() => setOpen(true)} />}
    </Stage>
  );
}

/** Hold-to-open gate: a 6-year-old taps, a grown-up holds. A ring fills over 3 s; letting go early resets it. */
export function ParentGate({ onPass }: { onPass: () => void }) {
  const [holding, setHolding] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const start = () => {
    setHolding(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(onPass, GATE_HOLD_MS);
  };
  const stop = () => {
    setHolding(false);
    clearTimeout(timer.current);
  };
  const R = 52;
  const C = 2 * Math.PI * R;
  return (
    <Card padding="28px 20px" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 18, textAlign: 'center' }}>
      <div style={{ fontSize: 20, fontWeight: 900 }}>{t('set.gateOnly')}</div>
      <div style={{ fontSize: 16, fontWeight: 800, color: '#3E7A4F' }}>{t('set.gateHint')}</div>
      <button
        type="button"
        className="ui-btn"
        aria-label={t('set.gateAria')}
        data-holding={holding}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture?.(e.pointerId);
          start();
        }}
        onPointerUp={stop}
        onPointerCancel={stop}
        onContextMenu={(e) => e.preventDefault()}
        style={{
          position: 'relative', width: 128, height: 128, borderRadius: '50%', border: 0, padding: 0, background: '#FFC940',
          boxShadow: '0 6px 0 #C78A10', display: 'flex', alignItems: 'center', justifyContent: 'center', touchAction: 'none',
          transform: holding ? 'translateY(4px)' : 'none', transition: 'transform .09s ease',
        }}
      >
        <svg width="128" height="128" viewBox="0 0 128 128" aria-hidden="true" style={{ position: 'absolute', inset: 0, transform: 'rotate(-90deg)' }}>
          <circle cx="64" cy="64" r={R} fill="none" stroke="rgba(31,59,42,.12)" strokeWidth={8} />
          <circle
            cx="64" cy="64" r={R} fill="none" stroke="#2F6B45" strokeWidth={8} strokeLinecap="round"
            strokeDasharray={C}
            strokeDashoffset={holding ? 0 : C}
            style={{ transition: holding ? `stroke-dashoffset ${GATE_HOLD_MS}ms linear` : 'stroke-dashoffset .2s ease' }}
          />
        </svg>
        <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="#1F3B2A" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="5" y="11" width="14" height="10" rx="2" />
          <path d="M8 11V8a4 4 0 0 1 8 0v3" />
        </svg>
      </button>
    </Card>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, minHeight: 48, flexWrap: 'wrap' }}>
      <div style={{ fontSize: 17, fontWeight: 900 }}>{label}</div>
      {children}
    </div>
  );
}

function SettingsPanel() {
  const fx = useFx();
  const settings = useGameStore((s) => s.settings);
  const { setNotation, setSetting, resetProgress } = useGameStore((s) => s.actions);
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetDone, setResetDone] = useState(false);
  const onOff = (v: boolean): OnOff => (v ? 'on' : 'off');
  const toggle = (key: keyof Pick<Settings, 'sound' | 'music' | 'haptics'>) => (v: OnOff) => {
    setSetting(key, v === 'on');
    fx.emit('toggle');
  };
  const motion: Motion = settings.reduceMotion === null ? 'os' : settings.reduceMotion ? 'on' : 'off';

  return (
    <div className="shell-scroll" style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', gap: 14, margin: '-8px -4px', padding: '8px 4px', animation: 'shell-fade-in .3s ease both' }}>
      <Card padding="10px 16px" style={{ display: 'flex', flexDirection: 'column', gap: 6, flexShrink: 0 }}>
        <Row label={t('set.language')}>
          <PillToggle
            compact
            ariaLabel={t('set.language')}
            value={settings.lang}
            options={LANGS.map((l) => ({ value: l, label: `${LANG_FLAG[l]} ${LANG_NAME[l]}` }))}
            onChange={(v) => {
              setSetting('lang', v);
              fx.emit('toggle');
            }}
          />
        </Row>
        <Row label={t('set.noteNames')}>
          <PillToggle
            compact
            ariaLabel={t('set.noteNames')}
            value={settings.notation}
            options={[
              { value: 'solfege', label: `${solfegeName('C')} ${solfegeName('D')} ${solfegeName('E')}` },
              { value: 'letters', label: 'C D E' },
              { value: 'both', label: t('set.both') },
            ]}
            onChange={(v) => {
              setNotation(v);
              fx.emit('toggle');
            }}
          />
        </Row>
        <Row label={t('set.sound')}>
          <PillToggle ariaLabel={t('set.sound')} value={onOff(settings.sound)} options={onOffOptions()} onChange={toggle('sound')} />
        </Row>
        <Row label={t('set.music')}>
          <PillToggle ariaLabel={t('set.music')} value={onOff(settings.music)} options={onOffOptions()} onChange={toggle('music')} />
        </Row>
        <Row label={t('set.haptics')}>
          <PillToggle ariaLabel={t('set.haptics')} value={onOff(settings.haptics)} options={onOffOptions()} onChange={toggle('haptics')} />
        </Row>
        <Row label={t('set.motion')}>
          <PillToggle
            compact
            ariaLabel={t('set.motion')}
            value={motion}
            options={[
              { value: 'os', label: t('set.auto') },
              { value: 'on', label: t('set.on') },
              { value: 'off', label: t('set.off') },
            ]}
            onChange={(v) => {
              setSetting('reduceMotion', v === 'os' ? null : v === 'on');
              fx.emit('toggle');
            }}
          />
        </Row>
      </Card>

      <Card padding="14px 16px" style={{ display: 'flex', flexDirection: 'column', gap: 10, flexShrink: 0 }}>
        {confirmReset ? (
          <>
            <div style={{ fontSize: 17, fontWeight: 900 }}>{t('set.eraseQ')}</div>
            <div style={{ fontSize: 14, fontWeight: 800, color: '#3E7A4F' }}>{t('set.eraseHint')}</div>
            <div style={{ display: 'flex', gap: 10 }}>
              <PillButton
                size="lg"
                background="#E2D6B4"
                style={{ flex: 1 }}
                onClick={() => {
                  resetProgress();
                  setConfirmReset(false);
                  setResetDone(true);
                }}
              >
                {t('set.eraseYes')}
              </PillButton>
              <CtaButton size="sm" variant="green" style={{ flex: 1 }} onClick={() => setConfirmReset(false)}>
                {t('set.keep')}
              </CtaButton>
            </div>
          </>
        ) : (
          <Row label={resetDone ? t('set.erased') : t('set.progress')}>
            <PillButton size="md" background="#F4EEDC" onClick={() => { setResetDone(false); setConfirmReset(true); }}>
              {t('set.reset')}
            </PillButton>
          </Row>
        )}
      </Card>

      <div style={{ fontSize: 13, fontWeight: 800, color: '#3E7A4F', textAlign: 'center', padding: '4px 8px', flexShrink: 0 }}>
        {t('set.credit')}
      </div>
    </div>
  );
}
