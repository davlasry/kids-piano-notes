import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.clear());
});

test('title → map → sticker book → back to map', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Play Do' })).toBeVisible({ timeout: 15_000 });
  // Letters bob and the Play button breathes forever, so they never count as "stable".
  await page.getByRole('button', { name: 'Play Do' }).click({ force: true });
  await page.getByRole('button', { name: 'Play', exact: true }).click({ force: true });

  await expect(page.getByTestId('map-board')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Level 1, play now' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Level 2, locked' })).toBeVisible();
  await expect(page.getByRole('button', { name: /Play level 1/ })).toBeVisible();

  await page.getByRole('button', { name: /Sticker book/ }).click({ force: true });
  await expect(page.getByText('My sticker book')).toBeVisible();
  await expect(page.getByTestId('sticker-count')).toHaveText('0 of 24');

  await page.getByRole('button', { name: 'Back to map' }).click();
  await expect(page.getByTestId('map-board')).toBeVisible();
  await expect(page.getByText('My sticker book')).toHaveCount(0);
});

test('map notation toggle updates the setting', async ({ page }) => {
  await page.goto('/?route=map');
  const abc = page.getByRole('group', { name: 'Note names' }).getByRole('button', { name: 'C D E' });
  await abc.click();
  await expect(abc).toHaveAttribute('aria-pressed', 'true');
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('piano-jungle') ?? '{}').state?.settings?.notation);
  expect(stored).toBe('letters');
});

test('settings gate opens only after a 3 s hold', async ({ page }) => {
  await page.goto('/?route=map');
  await page.getByRole('button', { name: 'Grown-ups: settings' }).click();
  const hold = page.getByRole('button', { name: /Hold for 3 seconds/ });
  await expect(hold).toBeVisible();

  const box = (await hold.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(800);
  await page.mouse.up();
  await page.waitForTimeout(2600);
  await expect(page.getByText('Sound effects')).toHaveCount(0);

  await page.mouse.down();
  await page.waitForTimeout(3300);
  await page.mouse.up();
  await expect(page.getByText('Sound effects')).toBeVisible();
  await expect(page.getByText(/Salamander Grand Piano/)).toBeVisible();

  await page.getByRole('group', { name: 'Music' }).getByRole('button', { name: 'Off' }).click();
  const music = await page.evaluate(() => JSON.parse(localStorage.getItem('piano-jungle') ?? '{}').state?.settings?.music);
  expect(music).toBe(false);
});

test('reward screen stamps the stars and peels the sticker', async ({ page }) => {
  await page.goto('/?route=reward');
  const stars = page.getByTestId('reward-stars');
  await expect(stars).toHaveAttribute('data-stars', '3');
  await expect(stars.locator('[data-earned="true"]')).toHaveCount(3);
  await page.getByRole('button', { name: 'Peel the mystery sticker' }).click();
  await expect(page.getByText(/New sticker: Sol!/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Back to the jungle' })).toBeVisible();
  await page.getByRole('button', { name: 'Back to the jungle' }).click();
  await expect(page.getByTestId('map-board')).toBeVisible();
});

for (const [w, h] of [[360, 640], [430, 932]] as const) {
  test(`no horizontal overflow at ${w}×${h}`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    for (const r of ['title', 'map', 'stickers', 'settings', 'reward']) {
      await page.goto(`/?route=${r}`);
      await page.waitForTimeout(300);
      const [sw, sh] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.scrollHeight]);
      expect(sw, r).toBeLessThanOrEqual(w);
      expect(sh, r).toBeLessThanOrEqual(h);
    }
  });
}
