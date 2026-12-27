// Draws the backgrounds of the preview pictures for the service, from the glasses of the running app.
// Only needed after a glass changed: node tools/draw-share-backgrounds.mjs <app address> <output folder>
// Needs Playwright and Chrome, which are not dependencies of the app.
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const [app, folder] = process.argv.slice(2);
const { chromium } = createRequire(process.env.PLAYWRIGHT_FROM ?? import.meta.url)(
  '@playwright/test',
);
const styles = readFileSync(
  new URL('../src/app/features/find/drink-styles.ts', import.meta.url),
  'utf8',
);
const slugs = [
  ...styles.slice(styles.indexOf('drinkStyles')).matchAll(/^ {2}'?([a-z-]+)'?: \{/gm),
].map(([, slug]) => slug);
const browser = await chromium.launch({ channel: 'chrome' });
const context = await browser.newContext({ reducedMotion: 'reduce', colorScheme: 'light' });
// Without a recipe, the glass shows the usual amounts and no marks.
await context.route(/\/recipes|googletagmanager/, (route) => route.abort());

async function draw() {
  const page = await context.newPage();
  await page.setViewportSize({ width: 1200, height: 630 });
  for (let slug = slugs.pop(); slug; slug = slugs.pop()) {
    await page.goto(`${app}/drinks/${slug}`);
    await page.waitForFunction(() =>
      document.querySelector(
        'app-drink-page h1 + p, app-drink-page [aria-label] svg, app-drink-glass svg g rect',
      ),
    );
    await page.waitForLoadState('networkidle');
    const picture = await page.evaluate(async () => {
      const svg = document.querySelector('app-drink-glass svg').cloneNode(true);
      svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
      const [, , width, height] = svg.getAttribute('viewBox').split(' ').map(Number);
      const tall = 560;
      svg.setAttribute('width', (tall * width) / height);
      svg.setAttribute('height', tall);
      const image = new Image();
      image.src = URL.createObjectURL(new Blob([svg.outerHTML], { type: 'image/svg+xml' }));
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = 1200;
      canvas.height = 630;
      const paint = canvas.getContext('2d');
      paint.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--tint');
      paint.fillRect(0, 0, 1200, 630);
      paint.drawImage(image, 965 - image.width / 2, 28, image.width, tall);
      return canvas.toDataURL('image/webp', 0.92).split(',')[1];
    });
    writeFileSync(`${folder}/${slug}.webp`, Buffer.from(picture, 'base64'));
  }
}
await Promise.all([draw(), draw(), draw(), draw()]);
await browser.close();
