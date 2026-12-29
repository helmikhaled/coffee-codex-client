# Architecture of the App

This repository is the app that people see. The
[architecture of the whole system](https://github.com/helmikhaled/coffee-codex-service/blob/main/docs/architecture.md), its ArchiMate
model and its decision records are in coffee-codex-service. This document says how the app itself is put together.

**State of 27 December 2026.** Everything below is built and tested.

In short:

1. Angular 21, in the browser only. The host serves plain files, and there is no server of our own behind them.
2. Pages use signals and load when someone opens them.
3. The API decides. The app hides what a person cannot do, but never relies on that.
4. It works without an account. Cups stay on the device until someone signs in.

## The parts

```mermaid
flowchart LR
  pages["Pages<br/>features/"] --> stores["Stores and facades<br/>signals"]
  stores --> services["API services"]
  services --> token["Adds the token<br/>core/auth"]
  token --> api(["Coffee Codex API"])
  stores --> device[("This device")]
  token -. "signs in" .-> auth0(["Auth0"])
```

| Folder | Holds |
| --- | --- |
| [contracts](../src/app/contracts) | The shapes that the API sends and takes |
| [core](../src/app/core) | What every page may need: sign-in, texts, the light or dark look, and who is signed in |
| [features](../src/app/features) | One folder for each part of the site, with its pages, stores and API services |
| [layout](../src/app/layout) | Header, footer, account menu and page numbers |
| [shared](../src/app/shared) | Small controls |

| Feature | Pages |
| --- | --- |
| [find](../src/app/features/find) | `/`, `/drinks/{drink}`, `/drinks/{drink}/near/{area}`, and the glasses that pour |
| [cups](../src/app/features/cups) | `/log`, `/my-list`, `/add`, `/add-place` |
| [home](../src/app/features/home) and [recipe](../src/app/features/recipe) | `/recipes`, `/r/{id}` |
| [brew](../src/app/features/brew) | `/brew/new`, `/brew/{id}/edit`, `/my-recipes` |
| [search](../src/app/features/search) | `/search` |
| [share](../src/app/features/share) | Share buttons and pictures of cups |
| [sign-in](../src/app/features/sign-in) and [settings](../src/app/features/settings) | `/sign-in`, `/settings` |
| [admin](../src/app/features/admin) and [mod](../src/app/features/mod) | `/admin` and its tabs |
| [about](../src/app/features/about) | `/manifesto`, `/privacy` |

Every public page also exists in Malay under `/ms`. Admin is in English only.

## How it works

- **State.** A page has its own store, or uses a facade that the whole app shares. Both hold signals, and components only show them.
  The page of a list, a filter or an area is in the address, so Back and shared links work.
- **Signing in.** The Auth0 library is large, so it loads only for people who sign in or are signed in. A small interceptor adds the
  token to the addresses that need it and to no others.
- **Cups without an account.** [guest-cups.service.ts](../src/app/features/cups/guest-cups.service.ts) keeps up to 30 of them, and
  [cup-ranking.ts](../src/app/features/cups/cup-ranking.ts) has the same rules and test cases as the API.
- **Glasses.** [drink-glass.ts](../src/app/features/find/drink-glass.ts) draws each drink as SVG from a few numbers in
  [drink-styles.ts](../src/app/features/find/drink-styles.ts). They stay sharp, need no download, and can follow a recipe.
- **Pictures of cups** are drawn on the device and handed to its share menu. They are never sent to us.
- **Finished pages.** Search engines, AI tools and chat apps may not run the app, so the build makes the pages for everyone, listed in
  [app.routes.server.ts](../src/app/app.routes.server.ts). [finish-pages.mjs](../tools/finish-pages.mjs) adds link previews for drinks near an
  area and the list for search engines. In the browser, [ready-page.ts](../src/app/core/page/ready-page.ts) keeps the finished page on the screen
  until the app has loaded. Every other page is made in the browser and stays out of search engines.
- **Texts.** English comes with the app, Malay loads when someone opens a Malay page.

## What stays on the device

| What | Why |
| --- | --- |
| Cups logged without an account | Until signing in moves them |
| An unfinished recipe | So that it survives closing the page |
| The last drink and area, and the look | So that the site opens the way it was left |
| The sign-in | Safari blocks the cookies of Auth0's address |

A position is asked for only after choosing "Near me", and is never kept.

## Qualities

| Quality | How |
| --- | --- |
| Quick to open | Every page but the first loads on demand. The build fails when the first download passes 1 MB |
| For everyone | WCAG AA contrast in light and dark, works from 320 pixels wide and with a keyboard, stands still for people who prefer less motion |
| Tested | Vitest runs the pages against answers of the API that are written in the tests |

## Known limits

- **The sign-in is kept in the storage of the browser.** A script from someone else on our pages could read it. The only one is the
  Google Analytics that was there before.
- **Finished pages can be a day old** for tools that do not run the app. People see what is true now.
- **The ranking rules exist twice**, here and in the API. A change has to be made in both.

## Where it runs

Azure Static Web Apps serves the files. A push to `main` runs the tests, works out the version and deploys. The same build runs every
night, so that the finished pages know new recipes and cafes.
