import { expect, test, type Page } from '@playwright/test';

const key = (page: Page, p: string) => page.locator(`.ui-key[data-pitch="${p}"]`);
const progress = (page: Page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem('piano-jungle') ?? '{}')?.state?.progress?.levels ?? {});

test.beforeEach(async ({ page }) => {
  await page.goto('/?route=play&mode=frogBridge&level=0');
  await page.evaluate(() => localStorage.removeItem('piano-jungle'));
  await page.reload();
});

test('wrong keys never advance; the right key glows after 2 misses', async ({ page }) => {
  await key(page, 'G4').click();
  await key(page, 'A4').click();
  await expect(page.locator('[data-testid=stone][data-landed]')).toHaveCount(0);
  await expect(key(page, 'E4')).toHaveCSS('animation-name', 'ui-hint');
  await key(page, 'E4').click();
  await expect(page.locator('[data-testid=stone][data-landed]')).toHaveCount(1);
  await expect(key(page, 'D4')).not.toHaveCSS('animation-name', 'ui-hint');
});

test('full crossing → play again → finish → reward', async ({ page }) => {
  const mary = ['E4', 'D4', 'C4', 'D4', 'E4'];
  for (const p of mary) await key(page, p).click();
  await expect(page.locator('[data-testid=stone][data-landed]')).toHaveCount(5);

  await page.getByRole('button', { name: 'You crossed! Play the song again' }).click();
  await expect(page.locator('[data-testid=stone][data-landed]')).toHaveCount(0);
  for (const p of mary) await key(page, p).click();

  await page.getByRole('button', { name: 'Finish and get my reward' }).click();
  await expect(page.getByText('Frog bridge')).toHaveCount(0);
  const levels = await progress(page);
  expect(levels['frogBridge:0']).toMatchObject({ plays: 1, stars: 3 });
});

test('back goes to the map', async ({ page }) => {
  await page.getByRole('button', { name: 'Back to map' }).click();
  await expect(page.getByText('Frog bridge')).toHaveCount(0);
});
