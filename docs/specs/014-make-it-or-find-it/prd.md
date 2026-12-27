# Make It or Find It

## Purpose

The app looked plain, and recipes and cafes did not lead to each other. The new design is built around the drink: make it at
home, or find it nearby. The rules for the data are in the
[service's spec](https://github.com/helmikhaled/coffee-codex-service/blob/main/docs/specs/014-make-it-or-find-it/prd.md).

## Look

- **From the kopitiam.** Jade green and tile pink, as on Nyonya tiles, with tangerine for scores. The pink matches the
  background of the recipe photos, so they blend into the page.
- **Photos lead.** Drinks are shown large, without boxes around them.
- **Type.** Gabarito for titles, Figtree for text.
- **Tile pattern.** Only in the footer and behind empty photos.
- Works as well in dark mode, with the same colours at night.

## Pages

- **Home**: one drink large, to make or find, then drinks to choose from, the latest cups and all recipes.
- **Recipe**: photo and facts first, then how to make it, then where to find it.
- **Drink** (`/drinks/{slug}`): the best cafes for it, and recipes to make it.
- Search results, my list, logging and the forms take the same colours and type.

## Acceptance Criteria

- From a recipe, a person reaches a cafe for that drink without searching. From a drink in the search, they reach a recipe.
- The location is only asked for after a tap. An area can be chosen instead.
- Texts and controls meet WCAG AA contrast in light and dark mode. No page scrolls sideways at 360 pixels.
- Everything is in English and Malay.
