// Draws the icons of the browser tab and the phone's home screen from public/favicon.svg.
// Only needed after the logo changed: node tools/draw-icons.mjs. Needs Playwright and Chrome, like draw-share-backgrounds.mjs.
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const { chromium } = createRequire(process.env.PLAYWRIGHT_FROM ?? import.meta.url)(
  '@playwright/test',
);
const svg = readFileSync('public/favicon.svg', 'utf8');
const browser = await chromium.launch({ channel: 'chrome' });
async function draw(size, picture = svg) {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  await page.setContent(`<style>body{margin:0}svg{display:block;width:100vw}</style>${picture}`);
  return page.screenshot({ omitBackground: true });
}
// Phones round the corners themselves.
writeFileSync('public/apple-touch-icon.png', await draw(180, svg.replace('rx="14"', '')));

// An .ico is a list of pictures.
const sizes = [16, 32, 48];
const pictures = await Promise.all(sizes.map((size) => draw(size)));
await browser.close();
const head = Buffer.alloc(6 + 16 * sizes.length);
head.writeUInt16LE(1, 2);
head.writeUInt16LE(sizes.length, 4);
let at = head.length;
sizes.forEach((size, i) => {
  const entry = 6 + 16 * i;
  head.writeUInt8(size, entry);
  head.writeUInt8(size, entry + 1);
  head.writeUInt16LE(1, entry + 4);
  head.writeUInt16LE(32, entry + 6);
  head.writeUInt32LE(pictures[i].length, entry + 8);
  head.writeUInt32LE(at, entry + 12);
  at += pictures[i].length;
});
writeFileSync('public/favicon.ico', Buffer.concat([head, ...pictures]));
