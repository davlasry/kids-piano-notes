import { useEffect, useRef } from 'react';
import { attachLayer } from './layer';

/** Mount once at app root: fixed overlay holding the pooled spark/star/ring nodes and the confetti canvas. */
export function FxLayer() {
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => attachLayer(rootRef.current!, canvasRef.current!), []);
  return (
    <div
      ref={rootRef}
      aria-hidden="true"
      data-fx-layer=""
      style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 1000, overflow: 'hidden' }}
    >
      <canvas ref={canvasRef} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} />
    </div>
  );
}
