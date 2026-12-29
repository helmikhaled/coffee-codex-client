// The build of Angular makes the pages for everyone. This gets them ready for the host. It
// - names them the way the host serves them,
// - adds a page for each drink near each area, because chat apps read the HTML of a shared link and do not run the app,
// - writes sitemap.xml, the list of pages for search engines, with the day each page last changed.
// It stops the build when a page did not load, so that the site that is live stays as it is.
// node tools/finish-pages.mjs [folder of the built app]
import { createHash } from 'node:crypto';
import { mkdir, readdir, readFile, rename, rmdir, writeFile } from 'node:fs/promises';
import { dirname, join, relative } from 'node:path';

const site = 'https://www.coffeecodex.my';
const settings = await readFile('src/environments/environment.production.ts', 'utf8');
const api = /apiBaseUrl =\s*'([^']+)'/.exec(settings)[1].replace(/\/+$/, '');
const folder = process.argv[2] ?? 'dist/coffee-codex-client/browser';

/** People write recipe titles, so nothing in them may become HTML. */
const escape = (text) => text.replace(/[&<>"']/g, (letter) => `&#${letter.charCodeAt(0)};`);

async function read(url) {
  for (let attempt = 1; ; attempt++) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(15000) });
      if (!response.ok) {
        throw new Error(`${url} answered ${response.status}`);
      }
      return await response.json();
    } catch (error) {
      if (attempt === 3) {
        throw error;
      }
      await new Promise((resolve) => setTimeout(resolve, 2000 * attempt));
    }
  }
}

async function inBatches(items, work) {
  for (let i = 0; i < items.length; i += 100) {
    await Promise.all(items.slice(i, i + 100).map(work));
  }
}

/** The host serves "piccolo.html" at ".../piccolo". For "piccolo/index.html" it would take another step. */
async function namePages() {
  const files = (await readdir(folder, { recursive: true, withFileTypes: true }))
    .filter((file) => file.isFile() && file.name === 'index.html')
    .map((file) => relative(folder, file.parentPath).replaceAll('\\', '/'));
  const pages = new Map();
  for (const path of files) {
    const from = join(folder, path, 'index.html');
    const html = await readFile(from, 'utf8');
    if (html.includes('content="noindex"')) {
      throw new Error(`/${path} did not load.`);
    }
    if (path) {
      await rename(from, join(folder, `${path}.html`));
      await rmdir(join(folder, path)).catch(() => {}); // Others are still in it.
    }
    pages.set(path, html);
  }
  if (pages.size < 50) {
    throw new Error(`Only ${pages.size} pages were made.`);
  }
  return pages;
}

/** Only for people who follow a shared link. Search engines are sent to the page of the drink itself. */
async function writeSharedAreas() {
  const empty = await readFile(join(folder, 'index.csr.html'), 'utf8');
  const place = /<!-- preview[\s\S]*?<!-- \/preview -->/;
  if (!place.test(empty)) {
    throw new Error('index.csr.html has no place for the preview.');
  }

  const [drinks, areas] = await Promise.all([read(`${api}/drinks`), read(`${api}/areas`)]);
  const languages = [
    {
      language: 'en',
      start: '',
      title: (drink, area) => `Best ${drink} near ${area}`,
      description: 'Ranked by the people who drink it. Or make one at home.',
    },
    {
      language: 'ms',
      start: 'ms/',
      title: (drink, area) => `${drink} terbaik dekat ${area}`,
      description: 'Dinilai oleh orang yang meminumnya. Atau buat sendiri di rumah.',
    },
  ];
  const pages = languages.flatMap((texts) =>
    drinks.flatMap((drink) => areas.map((area) => ({ ...texts, drink, area }))),
  );
  await inBatches(pages, async ({ language, start, title, description, drink, area }) => {
    const main = `${start}drinks/${drink.slug}`;
    const path = `${main}/near/${area.slug}`;
    const [heading, words] = [escape(title(drink.name, area.name)), escape(description)];
    const tags = [
      `<meta data-page name="description" content="${words}">`,
      '<meta data-page property="og:site_name" content="Coffee Codex">',
      '<meta data-page property="og:type" content="website">',
      `<meta data-page property="og:title" content="${heading}">`,
      `<meta data-page property="og:description" content="${words}">`,
      `<meta data-page property="og:url" content="${site}/${path}">`,
      `<link data-page rel="canonical" href="${site}/${main}">`,
      `<meta data-page property="og:image" content="${api}/share/${language}/drinks/${drink.slug}/${area.slug}.jpg">`,
      '<meta data-page property="og:image:width" content="1200">',
      '<meta data-page property="og:image:height" content="630">',
      '<meta data-page name="twitter:card" content="summary_large_image">',
    ];
    const html = empty
      .replace(place, () => tags.join('\n    '))
      .replace(/<title>.*?<\/title>/, () => `<title>${heading} | Coffee Codex</title>`)
      .replace('<html lang="en"', `<html lang="${language}"`);
    const file = join(folder, `${path}.html`);
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, html);
  });
  return pages.length;
}

/** What people read on a page, without the menus around it. */
const contentOf = (html) =>
  (/<main[\s\S]*<\/main>/.exec(html)?.[0] ?? html)
    .replace(/<(svg|select)[\s\S]*?<\/\1>/g, '')
    .replace(/<!--[\s\S]*?-->|<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ');

/** pages.json remembers what each page said, so that only a page with other words gets a new day. */
async function listPages(pages) {
  const before = await fetch(`${site}/pages.json`, { signal: AbortSignal.timeout(15000) })
    .then((response) => response.json())
    .catch(() => ({}));
  const today = new Date().toISOString().slice(0, 10);
  const now = {};
  for (const [path, html] of [...pages].sort(([a], [b]) => (a < b ? -1 : 1))) {
    const print = createHash('sha256').update(contentOf(html)).digest('hex').slice(0, 12);
    const known = before[`/${path}`];
    now[`/${path}`] = [print, known?.[0] === print ? known[1] : today];
  }
  const urls = Object.entries(now).map(
    ([path, [, day]]) =>
      `  <url><loc>${escape(site + path)}</loc><lastmod>${escape(day)}</lastmod></url>`,
  );
  await writeFile(join(folder, 'pages.json'), JSON.stringify(now));
  await writeFile(
    join(folder, 'sitemap.xml'),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`,
  );
}

const pages = await namePages();
const areas = await writeSharedAreas();
await listPages(pages);
console.log(`Pages for search engines: ${pages.size}. For shared links near an area: ${areas}.`);
