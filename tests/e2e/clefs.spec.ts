import { expect, test } from '@playwright/test';

test('meet the clefs: meet all three notes, then Try it with Kiki reaches the reward', async ({ page }) => {
  await page.goto('/?route=play&mode=clefs&level=0');
  for (const i of [0, 1, 2]) {
    const card = page.getByTestId(`clef-card-${i}`);
    await expect(card).toHaveAttribute('data-active', 'true');
    await card.click();
    await expect(card).toHaveAttribute('data-met', 'true');
  }
  await expect(page.getByTestId('clef-met')).toHaveCount(3);
  // The CTA breathes once the lesson is done, so it is never "stable" for Playwright.
  await page.getByRole('button', { name: 'Try it with Kiki' }).click({ force: true });
  await expect(page.getByTestId('clefs-stack')).toHaveCount(0);
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('piano-jungle') ?? '{}').state?.progress?.levels?.['clefs:0']);
  expect(saved).toMatchObject({ plays: 1, stars: 3 });
});

test('meet the clefs fits a 360×640 phone without scrolling', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await page.goto('/?route=play&mode=clefs&level=0');
  // Cards and CTA drop in first; measure once the first step lights up.
  await expect(page.getByTestId('clef-card-0')).toHaveAttribute('data-active', 'true');
  const cta = await page.getByRole('button', { name: 'Try it with Kiki' }).boundingBox();
  const tree = await page.getByTestId('clef-card-2').boundingBox();
  expect(cta!.y + cta!.height).toBeLessThanOrEqual(640);
  expect(tree!.y + tree!.height).toBeLessThanOrEqual(cta!.y);
});
