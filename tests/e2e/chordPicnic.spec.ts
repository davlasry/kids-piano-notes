import { expect, test, type Page } from '@playwright/test';

const CHORD_KEYS: Record<string, string[]> = {
  Do: ['C4', 'E4', 'G4'],
  Fa: ['F4', 'A4', 'C5'],
  Sol: ['G4', 'B4', 'D5'],
  'La m': ['C4', 'E4', 'A4'],
};

async function currentChord(page: Page): Promise<string[]> {
  const label = await page.locator('button[aria-label^="Hear the"]').getAttribute('aria-label');
  const name = label!.replace(/^Hear the /, '').replace(/ chord$/, '');
  const keys = CHORD_KEYS[name];
  expect(keys, `unknown chord ${name}`).toBeDefined();
  return keys!;
}

async function picnicPlays(page: Page): Promise<number> {
  return page.evaluate(() => {
    const raw = localStorage.getItem('piano-jungle');
    const levels = raw ? JSON.parse(raw).state?.progress?.levels : undefined;
    return levels?.['chordPicnic:0']?.plays ?? 0;
  });
}

test('level 0: build 5 chords, then land on the reward screen', async ({ page }) => {
  await page.goto('/?route=play&mode=chordPicnic&level=0');
  const seats = page.getByTestId('picnic-seat');
  await expect(seats).toHaveCount(3);

  for (let round = 0; round < 5; round++) {
    const keys = await currentChord(page);

    // A miss on round 1: wobble only, no friend leaves.
    if (round === 0) {
      const wrong = ['D4', 'F4', 'B4'].find((k) => !keys.includes(k))!;
      await page.locator(`button[data-pitch="${wrong}"]`).click();
      await expect(page.locator('[data-testid="picnic-seat"][data-on]')).toHaveCount(0);
    }

    for (const [i, k] of keys.entries()) {
      await page.locator(`button[data-pitch="${k}"]`).click();
      await expect(page.locator('[data-testid="picnic-seat"][data-on]')).toHaveCount(i + 1);
    }

    const next = page.getByRole('button', { name: 'Picnic time! Next chord' });
    await expect(next).toBeVisible();
    await next.click();
  }

  await expect(page.locator('[aria-label="Piano keys"]')).toHaveCount(0);
  await expect.poll(() => picnicPlays(page)).toBe(1);
});
