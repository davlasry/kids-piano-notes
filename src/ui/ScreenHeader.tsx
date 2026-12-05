import type { ReactNode } from 'react';
import { IconButton } from './paper';

/** Back button + title/subtitle + optional right slot (JBridge, JEcho, JPicnic, JRain, JClefs). */
export function ScreenHeader({
  title,
  subtitle,
  onBack,
  backLabel = 'Back to map',
  right,
  titleSize,
  titleColor,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  onBack?: () => void;
  backLabel?: string;
  right?: ReactNode;
  /** 22 with a subtitle (default), 26 for title-only headers (JClefs, JStickers). */
  titleSize?: number;
  titleColor?: string;
}) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, position: 'relative' }}>
      {onBack && <IconButton icon="back" ariaLabel={backLabel} onClick={onBack} />}
      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', lineHeight: 1.1 }}>
        <div style={{ fontSize: titleSize ?? (subtitle ? 22 : 26), fontWeight: 900, color: titleColor }}>{title}</div>
        {subtitle && <div style={{ fontSize: 14, fontWeight: 800, color: '#3E7A4F' }}>{subtitle}</div>}
      </div>
      {right}
    </div>
  );
}
