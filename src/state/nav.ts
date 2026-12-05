import { create } from 'zustand';
import type { ModeId } from '../core/types';
import type { SessionResult } from './types';

export type Route =
  | { name: 'title' }
  | { name: 'map' }
  | { name: 'settings' }
  | { name: 'stickers' }
  | { name: 'play'; mode: ModeId; level: number }
  | { name: 'reward'; result: SessionResult };

interface NavState {
  route: Route;
  go: (r: Route) => void;
}

/** Deep link for development/screenshots: ?route=play&mode=readStaff&level=0, ?route=map, ?route=reward */
function initialRoute(): Route {
  if (typeof location === 'undefined') return { name: 'title' };
  const q = new URLSearchParams(location.search);
  const name = q.get('route');
  if (name === 'play') return { name, mode: (q.get('mode') ?? 'findKey') as ModeId, level: Number(q.get('level') ?? 0) };
  if (name === 'reward') return { name, result: { mode: 'readStaff', level: 0, stars: 3, sticker: 'note-G' } };
  if (name === 'map' || name === 'settings' || name === 'stickers' || name === 'title') return { name };
  return { name: 'title' };
}

export const useNav = create<NavState>((set) => ({
  route: initialRoute(),
  go: (route) => set({ route }),
}));
