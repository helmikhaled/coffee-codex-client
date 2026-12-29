import { inject } from '@angular/core';
import { ActivatedRouteSnapshot, Router, Routes } from '@angular/router';
import { adminRoleGuard, moderatorRoleGuard } from './core/auth/admin-role.guard';
import { signedInGuard } from './core/auth/signed-in.guard';
import { I18nService } from './core/i18n/i18n.service';
import { Messages } from './core/i18n/messages.en';
import { pageTitle } from './core/page/describe-page';
import { FindPage } from './features/find/find-page';

/** The recipe library was the home page. Links to it with a search or filter still work. */
const olderLibraryLinks = ({ queryParams, parent }: ActivatedRouteSnapshot) =>
  ['search', 'category', 'tag'].some((name) => name in queryParams)
    ? inject(Router).createUrlTree([parent?.url.length ? '/ms/recipes' : '/recipes'], {
        queryParams,
      })
    : true;

/** The name in the tab. The pages for everyone describe themselves. */
const titled = (words: (t: Messages) => string) => () => pageTitle(words(inject(I18nService).t()));

/** Pages that exist in both languages: English at the root, Malay under /ms. */
const pages: Routes = [
  { path: '', component: FindPage, canActivate: [olderLibraryLinks] },
  {
    path: 'recipes',
    loadComponent: () => import('./features/home/recipes-page').then((m) => m.RecipesPage),
  },
  {
    path: 'r/:id',
    loadComponent: () => import('./features/recipe/recipe-page').then((m) => m.RecipePage),
  },
  {
    path: 'search',
    title: titled((t) => t.search.title),
    loadComponent: () => import('./features/search/search-page').then((m) => m.SearchPage),
  },
  {
    path: 'drinks',
    loadComponent: () => import('./features/find/drinks-page').then((m) => m.DrinksPage),
  },
  {
    path: 'drinks/:slug',
    loadComponent: () => import('./features/find/drink-page').then((m) => m.DrinkPage),
  },
  {
    path: 'drinks/:slug/near/:area',
    loadComponent: () => import('./features/find/drink-page').then((m) => m.DrinkPage),
  },
  {
    path: 'add',
    title: titled((t) => t.add.title),
    loadComponent: () => import('./features/cups/add-page').then((m) => m.AddPage),
  },
  {
    path: 'log',
    title: titled((t) => t.log.title),
    loadComponent: () => import('./features/cups/log-page').then((m) => m.LogPage),
  },
  {
    path: 'add-place',
    title: titled((t) => t.addPlace.title),
    loadComponent: () => import('./features/cups/add-place-page').then((m) => m.AddPlacePage),
    canActivate: [signedInGuard],
  },
  {
    path: 'brew/new',
    title: titled((t) => t.brew.title),
    loadComponent: () => import('./features/brew/recipe-form-page').then((m) => m.RecipeFormPage),
    canActivate: [signedInGuard],
  },
  {
    path: 'brew/:id/edit',
    title: titled((t) => t.recipe.edit),
    loadComponent: () => import('./features/brew/recipe-form-page').then((m) => m.RecipeFormPage),
    canActivate: [signedInGuard],
  },
  {
    path: 'my-list',
    title: titled((t) => t.myList.title),
    loadComponent: () => import('./features/cups/my-list-page').then((m) => m.MyListPage),
  },
  {
    path: 'my-recipes',
    title: titled((t) => t.myRecipes.title),
    loadComponent: () => import('./features/brew/my-recipes-page').then((m) => m.MyRecipesPage),
    canActivate: [signedInGuard],
  },
  {
    path: 'settings',
    title: titled((t) => t.settings.title),
    loadComponent: () => import('./features/settings/settings-page').then((m) => m.SettingsPage),
    canActivate: [signedInGuard],
  },
  {
    path: 'sign-in',
    title: titled((t) => t.nav.signIn),
    loadComponent: () => import('./features/sign-in/sign-in-page').then((m) => m.SignInPage),
  },
  {
    path: 'manifesto',
    loadComponent: () => import('./features/about/manifesto-page').then((m) => m.ManifestoPage),
  },
  {
    path: 'privacy',
    loadComponent: () => import('./features/about/privacy-page').then((m) => m.PrivacyPage),
  },
];

export const routes: Routes = [
  ...pages,
  {
    path: 'ms',
    children: pages,
    canActivate: [
      () =>
        inject(I18nService)
          .loadTexts('ms')
          .then(() => true),
    ],
  },
  {
    path: 'admin',
    title: titled((t) => t.account.admin),
    loadComponent: () => import('./features/admin/admin-shell').then((m) => m.AdminShell),
    canActivate: [moderatorRoleGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'overview' },
      {
        path: 'overview',
        loadComponent: () => import('./features/mod/overview-page').then((m) => m.OverviewPage),
      },
      {
        path: 'overview/cafes/:id',
        loadComponent: () =>
          import('./features/mod/manage-place-page').then((m) => m.ManagePlacePage),
      },
      {
        path: 'recipes',
        loadComponent: () =>
          import('./features/mod/review-recipes-page').then((m) => m.ReviewRecipesPage),
      },
      {
        path: 'reports',
        loadComponent: () => import('./features/mod/reports-page').then((m) => m.ReportsPage),
      },
      {
        path: 'new-accounts',
        loadComponent: () =>
          import('./features/mod/young-scores-page').then((m) => m.YoungScoresPage),
      },
      {
        path: 'menus',
        loadComponent: () => import('./features/mod/menus-page').then((m) => m.MenusPage),
      },
      {
        path: 'places',
        loadComponent: () =>
          import('./features/admin/admin-places-page').then((m) => m.AdminPlacesPage),
        canActivate: [adminRoleGuard],
      },
      {
        path: 'users',
        loadComponent: () =>
          import('./features/admin/admin-users-page').then((m) => m.AdminUsersPage),
        canActivate: [adminRoleGuard],
      },
    ],
  },
  // The pages of moderators had addresses of their own.
  { path: 'mod', pathMatch: 'full', redirectTo: 'admin/recipes' },
  { path: 'mod/:page', redirectTo: 'admin/:page' },
  {
    path: '**',
    loadComponent: () => import('./features/missing/missing-page').then((m) => m.MissingPage),
  },
];
