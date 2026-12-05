import { expect, test, type Page } from '@playwright/test';

const KEY_NAME: Record<string, string> = { C: 'Do C', D: 'Re D', E: 'Mi E', F: 'Fa F', G: 'Sol G', A: 'La A', B: 'Si B' };

async function feed(page: Page, rounds: number) {
  const prompt = page.getByTestId('prompt');
  for (let i = 0; i < rounds; i++) {
    const expected = (await prompt.getAttribute('data-expected'))!;
    await page.getByRole('button', { name: KEY_NAME[expected[0]!]!, exact: true }).click();
    if (i < rounds - 1) await expect(prompt).not.toHaveAttribute('data-expected', expected, { timeout: 5000 });
  }
}

/** Stars on every path stop before the first bass level, so the clef toggle shows. */
async function unlockBass(page: Page) {
  const stops = ['findKey:0', 'findKey:1', 'echo:0', 'findKey:2', 'echo:1', 'clefs:0', 'readStaff:0', 'findKey:3', 'readStaff:1', 'echo:2', 'frogBridge:0', 'readStaff:2', 'fruitParade:0', 'findKey:4', 'frogBridge:1'];
  const levels = Object.fromEntries(stops.map((k) => [k, { stars: 2, plays: 1 }]));
  await page.addInitScript((levels) => {
    localStorage.setItem(
      'piano-jungle',
      JSON.stringify({
        state: {
          settings: { notation: 'solfege', sound: true, music: false, haptics: true, reduceMotion: null, lastClef: 'treble' },
          progress: { levels, stickers: [], celebratedUnlocks: [] },
        },
        version: 1,
      }),
    );
  }, levels);
}

test('Feed Kiki: full treble session, "Kiki is full!" party, then the reward screen', async ({ page }) => {
  await page.goto('/?route=play&mode=readStaff&level=0');
  await expect(page.getByText('Squawk! Which note is this?')).toBeVisible();
  await expect(page.getByText('Keys around middle Do')).toBeVisible();
  await expect(page.getByRole('group', { name: 'Clef' })).toHaveCount(0);

  const expected = (await page.getByTestId('prompt').getAttribute('data-expected'))!;
  const wrong = Object.keys(KEY_NAME).filter((k) => k !== expected[0]);
  await page.getByRole('button', { name: KEY_NAME[wrong[0]!]!, exact: true }).click();
  await expect(page.getByText('Hmm… count the lines!')).toBeVisible();
  await page.getByRole('button', { name: KEY_NAME[wrong[1]!]!, exact: true }).click();
  await expect(page.getByText('Psst… look for the glow!')).toBeVisible();
  await expect(page.locator(`[data-pitch="${expected}"]`)).toHaveCSS('animation-name', 'ui-hint');

  await feed(page, 5);
  const party = page.getByRole('dialog', { name: 'Kiki is full!' });
  await expect(party).toBeVisible({ timeout: 5000 });
  await party.getByRole('button', { name: 'Open my sticker' }).click();
  await expect(page.getByTestId('reward-stars')).toBeVisible({ timeout: 5000 });
  await expect(page.getByTestId('reward-stars')).toHaveAttribute('data-stars', '2');
});

test('Feed Kiki: "Feed Kiki again" starts a fresh session', async ({ page }) => {
  await page.goto('/?route=play&mode=readStaff&level=0');
  await feed(page, 5);
  const party = page.getByRole('dialog', { name: 'Kiki is full!' });
  await party.getByRole('button', { name: 'Feed Kiki again' }).click();
  await expect(party).toHaveCount(0);
  await expect(page.getByRole('img', { name: '0 of 5 fed' })).toBeVisible();
  await feed(page, 1);
  await expect(page.getByRole('img', { name: '1 of 5 fed' })).toBeVisible();
});

test('Feed Kiki: bass level shows the clef toggle and switches clef', async ({ page }) => {
  await unlockBass(page);
  await page.goto('/?route=play&mode=readStaff&level=3');
  await expect(page.getByText('Keys below middle Do')).toBeVisible();
  await expect(page.getByRole('img', { name: 'Bass clef staff with one note' })).toBeVisible();
  const clef = page.getByRole('group', { name: 'Clef' });
  await expect(clef.getByRole('button', { name: 'Fa clef' })).toHaveAttribute('aria-pressed', 'true');
  expect((await page.getByTestId('prompt').getAttribute('data-expected'))!.endsWith('3')).toBe(true);

  await clef.getByRole('button', { name: 'Sol clef' }).click();
  await expect(page.getByRole('img', { name: 'Treble clef staff with one note' })).toBeVisible();
  await expect(page.getByText('Keys around middle Do')).toBeVisible();
  const lastClef = await page.evaluate(() => JSON.parse(localStorage.getItem('piano-jungle')!).state.settings.lastClef);
  expect(lastClef).toBe('treble');
});
