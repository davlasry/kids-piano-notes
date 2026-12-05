import type { Pitch } from './notes';

export type SongId = 'mary' | 'frereJacques' | 'twinkle';

export interface Song {
  id: SongId;
  title: string;
  /** Opening phrase only: 4–6 white keys in C4–B4 so it fits the bridge. */
  pitches: Pitch[];
}

export const SONGS: readonly Song[] = [
  { id: 'mary', title: 'Mary had a little lamb', pitches: ['E4', 'D4', 'C4', 'D4', 'E4'] },
  { id: 'frereJacques', title: 'Frère Jacques', pitches: ['C4', 'D4', 'E4', 'C4'] },
  { id: 'twinkle', title: 'Twinkle twinkle little star', pitches: ['C4', 'C4', 'G4', 'G4', 'A4', 'A4'] },
];

export function songById(id: SongId): Song {
  const s = SONGS.find((x) => x.id === id);
  if (!s) throw new Error(`unknown song ${id}`);
  return s;
}
