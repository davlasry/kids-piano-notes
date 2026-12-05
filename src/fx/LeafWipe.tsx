import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { motion } from 'motion/react';
import { fx } from './emit';
import { useReducedMotion } from './reducedMotion';
import { bezier, dur } from './tokens';

type Phase = 'idle' | 'wipe';

/**
 * Wrap the routed screen: on `routeKey` change two paper leaves sweep across (360 ms), the screen swaps
 * while they cover it, and a whoosh plays. Reduced motion → 150 ms ground-colour fade.
 */
export function LeafWipe({ routeKey, children }: { routeKey: string; children: ReactNode }) {
  const reduced = useReducedMotion();
  const [shownKey, setShownKey] = useState(routeKey);
  const [phase, setPhase] = useState<Phase>('idle');
  const [run, setRun] = useState(0);
  const lastChildren = useRef<ReactNode>(children);
  const switching = shownKey !== routeKey;

  useLayoutEffect(() => {
    if (!switching) lastChildren.current = children;
  });

  useEffect(() => {
    if (routeKey === shownKey) return;
    fx.emit('screenChange');
    setPhase('wipe');
    setRun((n) => n + 1);
    const total = reduced ? 300 : dur.screen;
    const swap = setTimeout(() => setShownKey(routeKey), total / 2);
    const end = setTimeout(() => setPhase('idle'), total + 80); // let the last frame land off-screen before unmounting
    return () => {
      clearTimeout(swap);
      clearTimeout(end);
    };
    // shownKey deliberately omitted: only a new route starts a wipe.
  }, [routeKey]);

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%' }}>
      {switching ? lastChildren.current : children}
      {phase === 'wipe' &&
        (reduced ? (
          <motion.div
            key={run}
            aria-hidden="true"
            style={{ position: 'absolute', inset: 0, background: '#F4EEDC', zIndex: 900, pointerEvents: 'none' }}
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 1, 1, 0] }}
            transition={{ duration: 0.3, times: [0, 0.5, 0.5, 1] }}
          />
        ) : (
          <div key={run} aria-hidden="true" style={{ position: 'absolute', inset: 0, overflow: 'hidden', zIndex: 900 }}>
            <Leaf top="-22%" from="-105%" to="105%" fill="#8CC77A" vein="#4E9A5E" rotate={-8} />
            <Leaf top="34%" from="105%" to="-105%" fill="#4E9A5E" vein="#2F6B45" rotate={-8} flip />
          </div>
        ))}
    </div>
  );
}

interface LeafProps {
  top: string;
  from: string;
  to: string;
  fill: string;
  vein: string;
  rotate: number;
  flip?: boolean;
}

// Stretched lens leaf (JStaff/FXKit leaf path language) with an offset paper shadow, midrib and side veins.
function Leaf({ top, from, to, fill, vein, rotate, flip }: LeafProps) {
  return (
    <motion.div
      style={{ position: 'absolute', left: '-45%', top, width: '190%', height: '92%', rotate, scaleX: flip ? -1 : 1 }}
      initial={{ x: from }}
      animate={{ x: [from, '0%', '0%', to] }}
      transition={{ duration: dur.screen / 1000, times: [0, 0.46, 0.54, 1], ease: [bezier.snappy, 'linear', [0.5, 0, 0.75, 0]] }}
    >
      <svg width="100%" height="100%" viewBox="0 0 400 240" preserveAspectRatio="none" aria-hidden="true">
        <path d="M2 128 C70 10 300 -6 398 118 C300 250 80 252 2 128 Z" fill="#2F6B45" opacity={0.35} transform="translate(0 8)" />
        <path d="M2 120 C70 2 300 -14 398 110 C300 242 80 244 2 120 Z" fill={fill} />
        <path d="M2 120 C120 108 260 104 398 110" stroke={vein} strokeWidth={4} fill="none" strokeLinecap="round" />
        <g stroke={vein} strokeWidth={3} fill="none" strokeLinecap="round">
          <path d="M90 114 C110 80 130 60 150 44" />
          <path d="M170 110 C190 76 210 56 232 40" />
          <path d="M250 108 C268 80 284 64 304 52" />
          <path d="M110 116 C130 150 150 170 172 186" />
          <path d="M190 112 C210 148 230 168 254 182" />
          <path d="M270 110 C288 140 304 156 326 166" />
        </g>
      </svg>
    </motion.div>
  );
}
