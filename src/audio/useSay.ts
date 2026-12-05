import { useEffect } from 'react';
import { audio } from './index';
import type { VoiceClip } from './types';

/** Speaks a clip once when the screen opens: the kids can't read the instructions yet. */
export function useSayOnMount(clip: VoiceClip, delayMs = 500): void {
  useEffect(() => {
    const id = setTimeout(() => audio.voice(clip), delayMs);
    return () => clearTimeout(id);
  }, []);
}
