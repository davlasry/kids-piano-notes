import type { ReactNode } from 'react';
import { audio } from '../audio';
import type { VoiceClip } from '../audio/types';
import { t } from '../i18n';
import { IconButton } from './paper';

/** Back button + title/subtitle + optional right slot (JBridge, JEcho, JPicnic, JRain, JClefs). */
export function ScreenHeader({
  title,
  subtitle,
  onBack,
  backLabel = t('back.map'),
  right,
  titleSize,
  titleColor,
  say,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  onBack?: () => void;
  backLabel?: string;
  right?: ReactNode;
  /** 22 with a subtitle (default), 26 for title-only headers (JClefs, JStickers). */
  titleSize?: number;
  titleColor?: string;
  /** Tapping the title speaks this clip again (for kids who can't read it). */
  say?: VoiceClip;
}) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, position: 'relative' }}>
      {onBack && <IconButton icon="back" ariaLabel={backLabel} onClick={onBack} />}
      <div
        role={say ? 'button' : undefined}
        aria-label={say ? t('say.again') : undefined}
        onClick={say ? () => audio.voice(say) : undefined}
        style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', lineHeight: 1.1, cursor: say ? 'pointer' : undefined }}
      >
        <div style={{ fontSize: titleSize ?? (subtitle ? 22 : 26), fontWeight: 900, color: titleColor }}>
          {title}
          {say && <span aria-hidden="true" style={{ fontSize: '0.8em', marginInlineStart: 6 }}>🔊</span>}
        </div>
        {subtitle && <div style={{ fontSize: 14, fontWeight: 800, color: '#3E7A4F' }}>{subtitle}</div>}
      </div>
      {right}
    </div>
  );
}
