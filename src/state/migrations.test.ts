import { DEFAULT_SETTINGS, migrate, migrations, sanitize, STORE_VERSION } from './migrations';

test('garbage or unversioned data → defaults', () => {
  for (const raw of [undefined, null, 'x', 42, []]) {
    expect(migrate(raw, 0)).toEqual({ settings: DEFAULT_SETTINGS, progress: { levels: {}, stickers: [], celebratedUnlocks: [] } });
  }
});

test('partial data keeps valid fields, repairs the rest', () => {
  const out = sanitize({
    settings: { notation: 'letters', sound: false, music: 'yes', reduceMotion: true, lastClef: 'alto' },
    progress: {
      levels: { 'findKey:0': { stars: 7, plays: 2.6 }, 'echo:0': 'bad', 'echo:1': { stars: -1 } },
      stickers: ['note-C', 'note-C', 3],
      celebratedUnlocks: ['echo', 'nope'],
    },
  });
  expect(out.settings).toEqual({ ...DEFAULT_SETTINGS, notation: 'letters', sound: false, reduceMotion: true });
  expect(out.progress).toEqual({
    levels: { 'findKey:0': { stars: 3, plays: 2 }, 'echo:1': { stars: 0, plays: 0 } },
    stickers: ['note-C'],
    celebratedUnlocks: ['echo'],
  });
});

test('migrations chain covers every version', () => {
  expect(STORE_VERSION).toBe(1);
  for (let v = 1; v <= STORE_VERSION; v++) expect(migrations[v]).toBeTypeOf('function');
  const v1 = { settings: { ...DEFAULT_SETTINGS, haptics: false }, progress: { levels: {}, stickers: ['note-G'], celebratedUnlocks: [] } };
  expect(migrate(v1, 1)).toEqual(v1);
  expect(migrate(v1, 0)).toEqual(v1);
});
