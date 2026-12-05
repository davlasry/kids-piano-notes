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

test('Feed Leo: a wrong tap then a full session lands on the reward screen', async ({ page }) => {
  await page.goto('/?route=play&mode=findKey&level=0');
  const prompt = page.getByTestId('prompt');
  await expect(page.getByText('I want THIS note!')).toBeVisible();

  const expected = (await prompt.getAttribute('data-expected'))!;
  const wrong = Object.keys(KEY_NAME).find((k) => k !== expected[0])!;
  await page.getByRole('button', { name: KEY_NAME[wrong]!, exact: true }).click();
  await expect(page.getByText('Hmm, not that one…')).toBeVisible();
  await expect(prompt).toHaveAttribute('data-expected', expected);

  await feed(page, 5);
  await expect(page.getByRole('img', { name: '5 of 5 fed' })).toBeVisible();
  await expect(page.getByTestId('reward-stars')).toBeVisible({ timeout: 5000 });
  await expect(page.getByTestId('reward-stars')).toHaveAttribute('data-stars', '3');
});

test('Feed Leo: the right key glows after two misses', async ({ page }) => {
  await page.goto('/?route=play&mode=findKey&level=0');
  const expected = (await page.getByTestId('prompt').getAttribute('data-expected'))!;
  const wrong = Object.keys(KEY_NAME).filter((k) => k !== expected[0]);
  for (const k of wrong.slice(0, 2)) await page.getByRole('button', { name: KEY_NAME[k]!, exact: true }).click();
  const key = page.locator(`[data-pitch="${expected}"]`);
  await expect(key).toHaveCSS('animation-name', 'ui-hint');
});
