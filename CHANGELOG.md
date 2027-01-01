# Changelog

Versions follow [Semantic Versioning](https://semver.org/).

## 1.4.0

### Added

- My list shows when each cup was logged, and can be sorted by best or newest

### Changed

- A cup is saved as soon as you press Save. Comparing it with another is optional and comes after
- The home page also shows drinks that are not on our list, as they were typed

## 1.3.0

### Added

- Answers to common questions on the pages of Flat White, Latte, Cappuccino, Piccolo and Dirty Latte, in English

### Changed

- The glass of a Dirty Latte has no ice

## 1.2.0

### Added

- Search engines and AI tools can read every drink and recipe, each with its own title and description
- All drinks on one page, from the footer
- A page for an address that does not exist

### Changed

- Pages show their words sooner, before the app has loaded

## 1.1.1

### Fixed

- A new page starts at its top, also after a link in the footer, and going back returns to where you were

## 1.1.0

### Added

- Admin starts with an overview of every cafe and recipe, to search, sort, and see what needs attention
- Moderators can put a cafe right: listed twice, missing from "near me", closed or hidden

## 1.0.4

### Fixed

- The form for a missing place says that only Klang Valley is possible for now

## 1.0.3

### Fixed

- A recipe without pictures starts with its name, without an empty box

## 1.0.2

### Fixed

- Recipe pictures show whole, without a faded edge, and the arrows are below them

## 1.0.1

### Fixed

- Search engines get a list of all pages, and the name of the site

## 1.0.0

"Rank Every Cup": from a library of recipes to a place where people who drink coffee help the people who make it. Why and how is in
the [build spec](https://github.com/helmikhaled/coffee-codex-service/blob/main/docs/SPEC.md).

### Added

- A home page that asks where the best cup of a drink is, with every drink drawn in its own glass
- A page for each drink: where to find it near you, and how to make it at home
- Logging a cup with scores, a photo and the price paid, also without an account, and your own ranking
- Adding a cafe from a Google Maps link
- Sharing and remixing recipes, with photos
- One Admin for reviewing recipes, reports, menus, cafes and people
- Links with their own picture in chat apps
- The manifesto and the privacy page

### Changed

- A new look and logo, made for phones first
- Recipes moved from the home page to `/recipes`. Links to the recipes of the first version open the page of that drink

### Removed

- The recipes of the first version
