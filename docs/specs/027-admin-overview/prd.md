# Overview for Moderators

## Problem

Nobody could see all cafes and recipes together. To find a cafe without a position, or a recipe that nobody has brewed, someone had to
look into the storage.

## What changes

Admin starts with a new tab, "Overview", for moderators and admins. It has two lists:

- **Cafes**: name, area, drinks on the menu, cups logged, whether it shows for "near me",
  status, added, updated. A cafe opens on Google Maps.
- **Recipes**: name, author, brews, status, added, updated. A recipe opens its page, or the form when it is not live.

Both can be searched and sorted by every column. "Needs attention" shows only what someone may want to look at, and says why. The search,
order and page are in the address, so Back returns to them.

Up to a small laptop the lists show without a table, with the same facts in two lines and the order in a menu.

The reasons are in [spec 027 of the service](https://github.com/helmikhaled/coffee-codex-service/blob/main/docs/specs/027-admin-overview/prd.md).

### Putting a cafe right

"Manage" opens a page about one cafe, with what a moderator can do:

- **Maybe listed twice**: the other cafe is there with its distance and its exact spot, as two cafes with one name give the same search
  on Google Maps. Keep one of the two, or say that both are real. The one with more cups, or else the longer menu, is suggested.
- **Not in "near me"**: there are three ways to give it a spot. Each shows a pin on a small OpenStreetMap first, and saves after a yes.
  - Paste its coordinates, copied by hand from another map.
  - Press "I'm here now" at the cafe. The phone has to be sure to within 100 m.
  - Correct the address. The pin is the middle of the street or building that was found. When nothing was, the page says why: the map
    does not have that name, the street is too long or there is more than one, or the map did not answer. The address can still be saved without a spot.
- **Any cafe**: it has closed, hide it, or show it again.

Cafes from OpenStreetMap follow the map, so their address and spot are corrected there. The page has the link.

## Not included

- Changing the name or the area of a cafe
- Moving cups from one cafe to another
- Charts
- A warning for cafes without cups or recipes without brews: the site is new, so that is nearly all of them. Sort by the column instead.
