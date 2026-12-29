import { inject } from '@angular/core';
import { RenderMode, ServerRoute } from '@angular/ssr';
import { firstValueFrom, map, retry } from 'rxjs';
import { CupsApiService } from './features/cups/cups-api.service';
import { RecipeListApiService } from './features/home/recipe-list-api.service';

/** Without these lists the build fails, and the site that is live stays as it is. */
const again = { count: 2, delay: 3000 };

const drinks = () =>
  firstValueFrom(
    inject(CupsApiService)
      .getDrinks()
      .pipe(
        retry(again),
        map((all) => all.map(({ slug }) => ({ slug }))),
      ),
  );

async function recipes(): Promise<{ id: string }[]> {
  const api = inject(RecipeListApiService);
  const found: { id: string }[] = [];
  for (let page = 1; ; page++) {
    const { items, totalCount } = await firstValueFrom(
      api.getRecipes({ page, pageSize: 50 }).pipe(retry(again)),
    );
    found.push(...items.map(({ id }) => ({ id })));
    if (!items.length || found.length >= totalCount) {
      return found;
    }
  }
}

/** The pages for everyone. They are made during the build, so that search engines and AI tools can read them. */
const ready: ServerRoute[] = ['', 'ms/'].flatMap((language): ServerRoute[] => [
  ...['', 'recipes', 'drinks', 'manifesto', 'privacy'].map((path): ServerRoute => ({
    path: (language + path).replace(/\/$/, ''),
    renderMode: RenderMode.Prerender,
  })),
  {
    path: `${language}drinks/:slug`,
    renderMode: RenderMode.Prerender,
    getPrerenderParams: drinks,
  },
  { path: `${language}r/:id`, renderMode: RenderMode.Prerender, getPrerenderParams: recipes },
]);

/** Every other page is made in the browser. */
export const serverRoutes: ServerRoute[] = [
  ...ready,
  { path: '**', renderMode: RenderMode.Client },
];
