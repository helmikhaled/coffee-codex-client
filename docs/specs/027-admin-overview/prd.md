# Overview for Moderators

## Problem

Nobody could see all cafes and recipes together. To find a cafe without a position, or a recipe that nobody has brewed, someone had to
look into the storage.

## What changes

Admin starts with a new tab, "Overview", for moderators and admins. It has two lists:

- **Cafes**: name, area, drinks on the menu, cups logged, whether it has a position, status, added, updated. A cafe opens on Google Maps.
- **Recipes**: name, author, brews, status, added, updated. A recipe opens its page, or the form when it is not live.

Both can be searched and sorted by every column. "Needs attention" shows only what someone may want to look at, and says why. The search,
order and page are in the address, so Back returns to them.

Up to a small laptop the lists show without a table, with the same facts in two lines and the order in a menu.

The reasons are in [spec 027 of the service](https://github.com/helmikhaled/coffee-codex-service/blob/main/docs/specs/027-admin-overview/prd.md).

## Not included

- Changing a cafe from here, such as closing it. This tab only shows.
- Charts
- A warning for cafes without cups or recipes without brews: the site is new, so that is nearly all of them. Sort by the column instead.
