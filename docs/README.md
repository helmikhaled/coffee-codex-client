# Documentation

Coffee Codex is built from specs. People decide what it should do and why, and write that down before any code. AI speeds up the
work after that.

## Where to start

| To see | Read |
| --- | --- |
| How the app is put together | [architecture.md](architecture.md) |
| The whole system, with an ArchiMate model and decision records | [The documentation of coffee-codex-service](https://github.com/helmikhaled/coffee-codex-service/blob/main/docs/README.md) |
| How one spec became a feature | [013 Add a cafe from a link](specs/013-add-cafe-from-link/prd.md): the spec, then the [code](../src/app/features/cups/add-place-page.ts), then the [tests](../src/app/features/cups/cups-pages.spec.ts) |
| Where it started | [vision.md](vision.md) and the first [design.md](design.md). Specs 014, 017 and 020 replaced that look |

## How a feature is made

1. **`prd.md`** says what it is for, what is in and out, and when it is done. It is written before the code.
2. **`plan.md`** says how. Small features leave it out.
3. **`tasks.md`** lists the steps.
4. **The code and its tests** follow, and the tests check the acceptance criteria.

A spec stays as it was when it was written. When a later decision replaces it, the list below says so. Where a feature needs both
repositories, the rules are in the spec of coffee-codex-service and the pages in the spec here.

## Specs

Built means that the code and its tests are in this repository. The task lists of 001 to 010 have no ticks. Their commits, such as
`[Plan] 003 Recipe Detail` and `[Implement] 003 Recipe Detail`, show the steps.

| Spec | Status | Code | Tests |
| --- | --- | --- | --- |
| [001 App shell](specs/001-app-shell/prd.md) | Built. New look since 014 | [layout](../src/app/layout) | [app.spec.ts](../src/app/app.spec.ts) |
| [002 Recipe listing](specs/002-recipe-listing/prd.md) | Built. Moved from the home page to `/recipes` by 015 | [home](../src/app/features/home) | [recipes-page.spec.ts](../src/app/features/home/recipes-page.spec.ts) |
| [003 Recipe detail](specs/003-recipe-detail/prd.md) | Built | [recipe](../src/app/features/recipe) | [recipe-page.spec.ts](../src/app/features/recipe/recipe-page.spec.ts) |
| [004 Image carousel](specs/004-image-carousel/prd.md) | Built | [recipe-hero-media.ts](../src/app/features/recipe/recipe-hero-media.ts) | [recipe-hero-media.spec.ts](../src/app/features/recipe/recipe-hero-media.spec.ts) |
| [005 Recipe filters](specs/005-recipe-filters/prd.md) | Built | [recipe-filters.ts](../src/app/features/home/recipe-filters.ts) | [recipes-page.spec.ts](../src/app/features/home/recipes-page.spec.ts) |
| [006 Recipe search](specs/006-recipe-search/prd.md) | Built | [recipe-list.store.ts](../src/app/features/home/recipe-list.store.ts) | [recipe-list.store.spec.ts](../src/app/features/home/recipe-list.store.spec.ts) |
| [007 Random recipe](specs/007-random-recipe/prd.md) | Built | [recipes-page.ts](../src/app/features/home/recipes-page.ts) | [recipes-page.spec.ts](../src/app/features/home/recipes-page.spec.ts) |
| [008 Recipe views](specs/008-recipe-views/prd.md) | Replaced. The app no longer counts views, and cups brewed at home took their place | [log-page.ts](../src/app/features/cups/log-page.ts) | [cups-pages.spec.ts](../src/app/features/cups/cups-pages.spec.ts) |
| [009 Authentication](specs/009-authentication/prd.md) | Built. Extended by 019 | [auth](../src/app/core/auth) | [auth.facade.spec.ts](../src/app/core/auth/auth.facade.spec.ts) |
| [010 Admin recipes](https://github.com/helmikhaled/coffee-codex-client/blob/b3d408f/docs/specs/010-admin-recipes/prd.md) | One of the first twelve. Never built, and replaced by the next one | | |
| [010 User access](specs/010-user-access/prd.md) | Replaced by three roles, without waiting for approval | [user](../src/app/core/user) | [user.facade.spec.ts](../src/app/core/user/user.facade.spec.ts) |
| [011 Image upload](specs/011-image-upload/prd.md) | Replaced by photos from members | [photos](../src/app/features/photos) | [recipe-pages.spec.ts](../src/app/features/brew/recipe-pages.spec.ts) |
| [012 Tags](specs/012-tags/prd.md) | Partly built: recipes can be filtered by tag, but the form for recipes has no tags | [recipe-filter-options.ts](../src/app/features/home/recipe-filter-options.ts) | [recipes-page.spec.ts](../src/app/features/home/recipes-page.spec.ts) |
| [013 Add a cafe from a link](specs/013-add-cafe-from-link/prd.md) | Built | [add-place-page.ts](../src/app/features/cups/add-place-page.ts) | [cups-pages.spec.ts](../src/app/features/cups/cups-pages.spec.ts) |
| [014 Make it or find it](specs/014-make-it-or-find-it/prd.md) | Built. Look and home page replaced by 015 and 017 | [recipe-page.ts](../src/app/features/recipe/recipe-page.ts) | [recipe-page.spec.ts](../src/app/features/recipe/recipe-page.spec.ts) |
| [015 Who serves it](specs/015-who-serves-it/prd.md) | Built | [find](../src/app/features/find) | [find-page.spec.ts](../src/app/features/find/find-page.spec.ts), [menus-page.spec.ts](../src/app/features/mod/menus-page.spec.ts) |
| [016 One drink list](specs/016-one-drink-list/prd.md) | Built | [drink-styles.ts](../src/app/features/find/drink-styles.ts), [read-drink.ts](../src/app/features/cups/read-drink.ts) | [glass-look.spec.ts](../src/app/features/find/glass-look.spec.ts) |
| [017 Ready for people](specs/017-ready-for-people/prd.md) | Built | [about](../src/app/features/about), [reports](../src/app/features/reports), [settings](../src/app/features/settings) | [settings-page.spec.ts](../src/app/features/settings/settings-page.spec.ts), [reports-page.spec.ts](../src/app/features/mod/reports-page.spec.ts) |
| [018 Share it](specs/018-share-it/prd.md) | First part built, to be tried in real chat apps once it is live | [share](../src/app/features/share), [finish-pages.mjs](../tools/finish-pages.mjs) | [share-cup.spec.ts](../src/app/features/share/share-cup.spec.ts) |
| [019 Email code](specs/019-email-code/prd.md) | Built, off in production until the mail service is connected | [sign-in](../src/app/features/sign-in) | [sign-in-page.spec.ts](../src/app/features/sign-in/sign-in-page.spec.ts) |
| [020 Logo and drink picker](specs/020-logo-and-picker/prd.md) | Built | [logo.ts](../src/app/layout/logo/logo.ts), [drink-pick.ts](../src/app/features/find/drink-pick.ts) | [drink-row.spec.ts](../src/app/layout/drink-row/drink-row.spec.ts) |
| [021 Pages and one admin](specs/021-pages-and-admin/prd.md) | Built | [pager.ts](../src/app/layout/pager/pager.ts), [admin-shell.ts](../src/app/features/admin/admin-shell.ts) | [pager.spec.ts](../src/app/layout/pager/pager.spec.ts), [admin-shell.spec.ts](../src/app/features/admin/admin-shell.spec.ts) |
| [022 Old recipe links](specs/022-old-recipe-links/prd.md) | Built | [first-recipes.ts](../src/app/features/recipe/first-recipes.ts) | [recipe-page.spec.ts](../src/app/features/recipe/recipe-page.spec.ts) |
| [023 Found on Google](specs/023-found-on-google/prd.md) | Built | [finish-pages.mjs](../tools/finish-pages.mjs), [robots.txt](../public/robots.txt) | None. Checked on the built site |
| [024 Whole recipe pictures](specs/024-whole-recipe-pictures/prd.md) | Built | [recipe-hero-media.ts](../src/app/features/recipe/recipe-hero-media.ts) | [recipe-hero-media.spec.ts](../src/app/features/recipe/recipe-hero-media.spec.ts) |
| [025 Recipe without pictures](specs/025-recipe-without-pictures/prd.md) | Built | [recipe-page.ts](../src/app/features/recipe/recipe-page.ts) | [recipe-page.spec.ts](../src/app/features/recipe/recipe-page.spec.ts) |
| [026 Klang Valley only](specs/026-klang-valley-only/prd.md) | Built | [add-place-page.ts](../src/app/features/cups/add-place-page.ts) | [cups-pages.spec.ts](../src/app/features/cups/cups-pages.spec.ts) |
| [027 Overview for moderators](specs/027-admin-overview/prd.md) | Built | [overview-page.ts](../src/app/features/mod/overview-page.ts), [manage-place-page.ts](../src/app/features/mod/manage-place-page.ts) | [overview-page.spec.ts](../src/app/features/mod/overview-page.spec.ts), [manage-place-page.spec.ts](../src/app/features/mod/manage-place-page.spec.ts) |
| [028 Start at the top](specs/028-start-at-the-top/prd.md) | Built | [start-at-the-top.ts](../src/app/core/scroll/start-at-the-top.ts) | [start-at-the-top.spec.ts](../src/app/core/scroll/start-at-the-top.spec.ts) |
| [029 Found by search and AI](specs/029-found-by-search-and-ai/prd.md) | Built | [app.routes.server.ts](../src/app/app.routes.server.ts), [page](../src/app/core/page), [finish-pages.mjs](../tools/finish-pages.mjs) | [describe-page.spec.ts](../src/app/core/page/describe-page.spec.ts), [ready-page.spec.ts](../src/app/core/page/ready-page.spec.ts), [recipe-data.spec.ts](../src/app/features/recipe/recipe-data.spec.ts) |
| [030 Drink guides](specs/030-drink-guides/prd.md) | Built | [drink-guide.ts](../src/app/features/find/drink-guide.ts), [drink-guides.ts](../src/app/features/find/drink-guides.ts) | [drink-page.spec.ts](../src/app/features/find/drink-page.spec.ts) |
| [031 Save first, compare later](specs/031-save-first/prd.md) | Built | [log-page.ts](../src/app/features/cups/log-page.ts), [my-list-page.ts](../src/app/features/cups/my-list-page.ts), [latest-cups.ts](../src/app/features/find/latest-cups.ts) | [cups-pages.spec.ts](../src/app/features/cups/cups-pages.spec.ts), [find-page.spec.ts](../src/app/features/find/find-page.spec.ts) |
