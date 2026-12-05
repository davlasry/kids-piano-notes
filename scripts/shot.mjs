// Usage: node scripts/shot.mjs <url> <out.png> [width=390] [height=844] [waitMs=800]
// Headless phone-sized screenshot for comparing a screen against its design board.
import { chromium } from '@playwright/test';

const [url, out, w = '390', h = '844', wait = '800'] = process.argv.slice(2);
const browser = await chromium.launch({ channel: process.env.PW_CHANNEL ?? 'chrome' });
const page = await browser.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: 2 });
page.on('pageerror', (e) => console.error('pageerror:', e.message));
page.on('console', (m) => m.type() === 'error' && console.error('console:', m.text()));
await page.goto(url, { waitUntil: 'networkidle' });
await page.waitForTimeout(+wait);
await page.screenshot({ path: out });
await browser.close();
console.log('saved', out);
