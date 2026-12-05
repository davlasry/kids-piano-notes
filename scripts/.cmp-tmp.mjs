import { chromium } from '@playwright/test';
import { readFileSync, writeFileSync } from 'node:fs';
const S = process.argv[2];
const pairs = [
  ['JTitle', '?route=title'], ['JMap', '?route=map'], ['JunglePlay', '?route=play&mode=findKey&level=0'],
  ['JStaff', '?route=play&mode=readStaff&level=0'], ['JEcho', '?route=play&mode=echo&level=0'],
  ['JClefs', '?route=play&mode=clefs&level=0'], ['JBridge', '?route=play&mode=frogBridge&level=0'],
  ['JRain', '?route=play&mode=fruitParade&level=0'], ['JPicnic', '?route=play&mode=chordPicnic&level=0'],
  ['JReward', '?route=reward'], ['JStickers', '?route=stickers'],
];
const b = await chromium.launch({ channel: 'chrome' });
const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
for (const [ref, q] of pairs) {
  await p.goto('http://localhost:5220/' + q, { waitUntil: 'networkidle' });
  await p.waitForTimeout(2500);
  await p.screenshot({ path: `${S}/app/${ref}.png` });
}
const c = await b.newPage({ viewport: { width: 800, height: 870 } });
for (const [ref] of pairs) {
  const a = readFileSync(`${S}/ref/${ref}.png`).toString('base64');
  const m = readFileSync(`${S}/app/${ref}.png`).toString('base64');
  await c.setContent(`<body style="margin:0;display:flex;gap:20px;background:#888;font:bold 14px sans-serif"><div><div>DESIGN ${ref}</div><img width=390 src="data:image/png;base64,${a}"></div><div><div>APP</div><img width=390 src="data:image/png;base64,${m}"></div></body>`);
  await c.screenshot({ path: `${S}/cmp/${ref}.png` });
}
await b.close();
console.log('done');
