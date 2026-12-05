import { expect, test, type Page } from '@playwright/test';
import { getLevel } from '../../src/core/levels';
import { makeRounds } from '../../src/core/rounds';

const SEED = 'e2e';

async function stored(page: Page, key: string) {
  return page.evaluate((k) => JSON.parse(localStorage.getItem('piano-jungle') ?? '{}').state?.progress?.levels?.[k] ?? null, key);
}

async function playSession(page: Page, level: number) {
  // ?seed= pins the screen's rounds, so the test knows each song without listening.
  const rounds = makeRounds(getLevel('echo', level), SEED);
  await page.goto(`/?route=play&mode=echo&level=${level}&seed=${SEED}`);
  const title = page.getByTestId('echo-title');
  await page.getByRole('button', { name: 'Listen' }).click();
  for (const round of rounds) {
    await expect(page.getByTestId('echo-slot')).toHaveCount(round.expected.length);
    await expect(title).toHaveText('Your turn!', { timeout: 8000 });
    for (const p of round.expected) await page.locator(`button[data-pitch="${p}"]`).click();
    await expect(title).toHaveText('Perfect echo!');
  }
  await expect(page.getByTestId('echo-screen')).toHaveCount(0, { timeout: 6000 });
  expect(await stored(page, `echo:${level}`)).toMatchObject({ plays: 1, stars: 3 });
}

test('echo with pads: full session reaches the reward', async ({ page }) => {
  test.setTimeout(90_000);
  await playSession(page, 0);
});

test('echo with the keyboard: full session reaches the reward', async ({ page }) => {
  test.setTimeout(90_000);
  await playSession(page, 2);
});

test('a wrong pad makes the singer sing again', async ({ page }) => {
  const [first] = makeRounds(getLevel('echo', 0), SEED);
  await page.goto(`/?route=play&mode=echo&level=0&seed=${SEED}`);
  await page.getByRole('button', { name: 'Listen' }).click();
  await expect(page.getByTestId('echo-title')).toHaveText('Your turn!', { timeout: 8000 });
  await page.locator(`button[data-pitch]:not([data-pitch="${first!.expected[0]}"])`).first().click();
  await expect(page.getByTestId('echo-title')).toHaveText('Listen…');
  await expect(page.getByTestId('echo-title')).toHaveText('Your turn!');
});
