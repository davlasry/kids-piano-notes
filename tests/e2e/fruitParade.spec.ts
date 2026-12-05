import { expect, test, type Page } from '@playwright/test';

const progress = (page: Page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem('piano-jungle') ?? '{}')?.state?.progress?.levels ?? {});

// Level 0 tints the catchable fruit's key (data-tint) — the test reads it like a kid reads the glow.
async function catchNext(page: Page) {
  const root = page.locator('.fp[data-tint]');
  await root.waitFor({ timeout: 15_000 });
  const p = await root.getAttribute('data-tint');
  await page.locator(`.ui-key[data-pitch="${p}"]`).click();
}

test.beforeEach(async ({ page }) => {
  await page.goto('/?route=play&mode=fruitParade&level=0');
  await page.evaluate(() => localStorage.removeItem('piano-jungle'));
  await page.reload();
});

test('a missed fruit rolls back instead of ending the game', async ({ page }) => {
  test.setTimeout(60_000);
  await page.locator('.fp[data-tint]').waitFor({ timeout: 15_000 });
  await page.locator('.fp:not([data-tint])').waitFor({ timeout: 15_000 });
  await expect(page.locator('[data-testid=fruit]')).toHaveCount(5);
  await expect(page.getByTestId('fruit-count')).toHaveText('x0');
});

test('full session: 5 catches → reward', async ({ page }) => {
  test.setTimeout(90_000);
  for (let i = 1; i <= 5; i++) {
    await catchNext(page);
    await expect(page.locator('[data-testid=fruit]')).toHaveCount(5 - i);
  }
  await expect(page.getByText('Fruit parade')).toHaveCount(0, { timeout: 5_000 });
  const levels = await progress(page);
  expect(levels['fruitParade:0']).toMatchObject({ plays: 1 });
});
