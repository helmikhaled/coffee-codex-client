// Chat apps read the HTML of a link and do not run the app. So after a build, this writes a copy of index.html for each
// drink, area and recipe, with its own title and picture. Without the lists, the build goes on and the previews are general.
// It also writes sitemap.xml, the list of pages for search engines.
// node tools/write-previews.mjs [address of the API] [folder of the built app]
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';

const site = 'https://www.coffeecodex.my';
const settings = await readFile('src/environments/environment.production.ts', 'utf8');
const api = (process.argv[2] ?? /apiBaseUrl =\s*'([^']+)'/.exec(settings)[1]).replace(/\/+$/, '');
const folder = process.argv[3] ?? 'dist/coffee-codex-client/browser';
const index = await readFile(join(folder, 'index.html'), 'utf8');
const place = /<!-- preview[\s\S]*?<!-- \/preview -->/;
if (!place.test(index)) {
  throw new Error('index.html has no place for the preview.');
}

/** Paths for search engines. A drink near one area is left out, because its main page is the one of the drink. */
const listed = ['', 'recipes', 'manifesto', 'privacy'].flatMap((path) => [path, path ? `ms/${path}` : 'ms']);

const texts = {
  en: {
    folder: '',
    drink: (drink, area) => `Best ${drink} ${area ? `near ${area}` : 'in Klang Valley'}`,
    recipeHelp: 'How to make it at home, step by step.',
    drinkHelp: 'Ranked by the people who drink it. Or make one at home.',
    recipe: ({ title, authorName, timeInMinutes }) =>
      `${title} by ${authorName}${timeInMinutes ? `, ${timeInMinutes} min` : ''}`,
  },
  ms: {
    folder: 'ms/',
    drink: (drink, area) => `${drink} terbaik ${area ? `dekat ${area}` : 'di Lembah Klang'}`,
    recipeHelp: 'Cara membuatnya di rumah, langkah demi langkah.',
    drinkHelp: 'Dinilai oleh orang yang meminumnya. Atau buat sendiri di rumah.',
    recipe: ({ title, authorName, timeInMinutes }) =>
      `${title} oleh ${authorName}${timeInMinutes ? `, ${timeInMinutes} min` : ''}`,
  },
};

async function read(path) {
  for (let attempt = 1; ; attempt++) {
    try {
      const response = await fetch(api + path, { signal: AbortSignal.timeout(15000) });
      if (!response.ok) {
        throw new Error(`${path} answered ${response.status}`);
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

/** People write recipe titles, so nothing in them may become HTML. */
const escape = (text) => text.replace(/[&<>"']/g, (letter) => `&#${letter.charCodeAt(0)};`);

async function write(path, { title, description, image, size, canonical }) {
  if (!canonical || canonical === path) {
    listed.push(path);
  }
  const tags = [
    `<meta name="description" content="${escape(description)}" />`,
    '<meta property="og:site_name" content="Coffee Codex" />',
    '<meta property="og:type" content="website" />',
    `<meta property="og:title" content="${escape(title)}" />`,
    `<meta property="og:description" content="${escape(description)}" />`,
    `<meta property="og:url" content="${site}/${path}" />`,
    `<link rel="canonical" href="${site}/${canonical ?? path}" />`,
    ...(image
      ? [
          `<meta property="og:image" content="${escape(image)}" />`,
          '<meta name="twitter:card" content="summary_large_image" />',
        ]
      : []),
    ...(size
      ? [
          `<meta property="og:image:width" content="${size[0]}" />`,
          `<meta property="og:image:height" content="${size[1]}" />`,
        ]
      : []),
  ];
  const html = index
    .replace(place, () => tags.join('\n    '))
    .replace(/<title>.*?<\/title>/, () => `<title>${escape(title)} | Coffee Codex</title>`)
    .replace('<html lang="en"', `<html lang="${path.startsWith('ms/') ? 'ms' : 'en'}"`);
  // The host serves "bangsar.html" at ".../bangsar", without another step.
  const file = join(folder, `${path}.html`);
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, html);
}

async function inBatches(items, work) {
  for (let i = 0; i < items.length; i += 100) {
    await Promise.all(items.slice(i, i + 100).map(work));
  }
  return items.length;
}

async function writeDrinks() {
  const [drinks, areas] = await Promise.all([read('/drinks'), read('/areas')]);
  const pages = Object.entries(texts).flatMap(([language, text]) =>
    drinks.flatMap(({ slug, name }) =>
      [null, ...areas].map((area) => ({
        path: `${text.folder}drinks/${slug}${area ? `/near/${area.slug}` : ''}`,
        canonical: `${text.folder}drinks/${slug}`,
        title: text.drink(name, area?.name),
        description: text.drinkHelp,
        image: `${api}/share/${language}/drinks/${slug}/${area?.slug ?? 'all'}.jpg`,
        size: [1200, 630],
      })),
    ),
  );
  return inBatches(pages, ({ path, ...page }) => write(path, page));
}

async function readRecipes() {
  const recipes = [];
  for (let page = 1; ; page++) {
    const { items, totalCount } = await read(`/recipes?page=${page}&pageSize=50`);
    recipes.push(...items);
    if (!items.length || recipes.length >= totalCount) {
      return recipes;
    }
  }
}

async function writeRecipes() {
  const recipes = await readRecipes();
  return inBatches(
    recipes.flatMap((recipe) => Object.values(texts).map((text) => ({ recipe, text }))),
    ({ recipe, text }) =>
      write(`${text.folder}r/${recipe.id}`, {
        title: text.recipe(recipe),
        description: text.recipeHelp,
        image: recipe.thumbnailUrl && new URL(recipe.thumbnailUrl, api).href,
      }),
  );
}

for (const [name, work] of [
  ['drinks', writeDrinks],
  ['recipes', writeRecipes],
]) {
  try {
    console.log(`Previews for ${name}: ${await work()} pages`);
  } catch (error) {
    // Shown as a warning on the page of the build.
    console.log(`::warning::No previews for ${name}: ${error.message}`);
  }
}

const urls = listed.sort().map((path) => `  <url><loc>${escape(`${site}/${path}`)}</loc></url>`);
await writeFile(
  join(folder, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`,
);
console.log(`Pages for search engines: ${urls.length}`);
