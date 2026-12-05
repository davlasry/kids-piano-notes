import { STICKERS } from '../core/stickers';
import { DEFAULT_SETTINGS } from './migrations';
import { STORE_NAME, starsFor, stickerCount, totalStars, useGameStore } from './store';

const actions = () => useGameStore.getState().actions;

beforeEach(() => {
  actions().resetProgress();
  useGameStore.setState({ settings: { ...DEFAULT_SETTINGS } });
});

test('defaults', () => {
  expect(useGameStore.getState().settings).toEqual({
    notation: 'solfege', sound: true, music: true, haptics: true, reduceMotion: null, lastClef: 'treble', lang: 'en',
  });
});

test('settings actions', () => {
  actions().setNotation('letters');
  actions().setSetting('music', false);
  actions().setSetting('lastClef', 'bass');
  expect(useGameStore.getState().settings).toMatchObject({ notation: 'letters', music: false, lastClef: 'bass' });
});

test('recordSession keeps best stars, counts plays, awards stickers', () => {
  const r1 = actions().recordSession({ mode: 'findKey', level: 0, misses: 0 });
  expect(r1).toEqual({ mode: 'findKey', level: 0, stars: 3, sticker: 'animal-leo' });
  const r2 = actions().recordSession({ mode: 'findKey', level: 0, misses: 9 });
  expect(r2.stars).toBe(1);
  expect(r2.sticker).toBe('note-C');
  const p = useGameStore.getState().progress;
  expect(p.levels['findKey:0']).toEqual({ stars: 3, plays: 2 });
  expect(starsFor(p, 'findKey', 0)).toBe(3);
  expect(starsFor(p, 'echo', 0)).toBe(0);
  expect(totalStars(p)).toBe(3);
  expect(stickerCount(p)).toBe(2);
});

test('sticker is null once the book is full', () => {
  useGameStore.setState((s) => ({ progress: { ...s.progress, stickers: STICKERS.map((x) => x.id) } }));
  expect(actions().recordSession({ mode: 'echo', level: 0, misses: 3 }).sticker).toBeNull();
});

test('markUnlockCelebrated is idempotent; reset clears progress only', () => {
  actions().markUnlockCelebrated('echo');
  actions().markUnlockCelebrated('echo');
  expect(useGameStore.getState().progress.celebratedUnlocks).toEqual(['echo']);
  actions().setNotation('both');
  actions().resetProgress();
  expect(useGameStore.getState().progress).toEqual({ levels: {}, stickers: [], celebratedUnlocks: [] });
  expect(useGameStore.getState().settings.notation).toBe('both');
});

test('persists settings + progress (not actions) under piano-jungle v1', () => {
  actions().recordSession({ mode: 'findKey', level: 0, misses: 0 });
  const saved = JSON.parse(localStorage.getItem(STORE_NAME)!);
  expect(saved.version).toBe(1);
  expect(Object.keys(saved.state).sort()).toEqual(['progress', 'settings']);
  expect(saved.state.progress.levels['findKey:0'].stars).toBe(3);
});

test('rehydrates and repairs stored data', async () => {
  localStorage.setItem(STORE_NAME, JSON.stringify({ version: 1, state: { settings: { notation: 'letters' }, progress: { levels: { 'echo:0': { stars: 2, plays: 1 } } } } }));
  await useGameStore.persist.rehydrate();
  const s = useGameStore.getState();
  expect(s.settings).toEqual({ ...DEFAULT_SETTINGS, notation: 'letters' });
  expect(s.progress.levels['echo:0']).toEqual({ stars: 2, plays: 1 });
  expect(s.progress.stickers).toEqual([]);
  expect(typeof s.actions.recordSession).toBe('function');
});

test('rehydrates an old version through migrate', async () => {
  localStorage.setItem(STORE_NAME, JSON.stringify({ version: 0, state: { settings: { sound: false } } }));
  await useGameStore.persist.rehydrate();
  expect(useGameStore.getState().settings).toEqual({ ...DEFAULT_SETTINGS, sound: false });
});
