import { useNoteSession, type NoteSession } from './useNoteSession';

/** JunglePlay board: next note 900 ms after Leo eats; the board has no end party, so the reward follows on the same beat. */
export const FIND_KEY_TIMING = { nextMs: 900, endMs: 900 } as const;

export function useFindKeyRound(level: number, onEnd: (totalMisses: number) => void): NoteSession {
  return useNoteSession({ mode: 'findKey', level, ...FIND_KEY_TIMING, onEnd });
}
