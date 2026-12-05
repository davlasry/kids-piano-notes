import { forwardRef } from 'react';
import { uiAnim } from '../../ui';

/** JunglePlay's 22 px progress dots (ui ProgressDots is the 12 px JStaff variant). Fill waits for the flying star. */
export const FeedDots = forwardRef<HTMLDivElement, { total: number; filled: number; bumpKey: number }>(function FeedDots(
  { total, filled, bumpKey },
  ref,
) {
  return (
    <div ref={ref} role="img" style={{ display: 'flex', gap: 6 }} aria-label={`${filled} of ${total} fed`}>
      {Array.from({ length: total }, (_, i) => {
        const bump = bumpKey > 0 && i === filled - 1;
        return (
          <div
            key={bump ? `${i}-${bumpKey}` : i}
            data-dot={i}
            style={{
              width: 22,
              height: 22,
              borderRadius: '50%',
              background: i < filled ? '#FF8A3D' : '#B9DDB0',
              boxShadow: 'inset 0 -3px 0 rgba(0,0,0,0.12)',
              transition: 'background .2s ease .62s',
              animation: bump ? uiAnim.dot : 'none',
            }}
          />
        );
      })}
    </div>
  );
});
