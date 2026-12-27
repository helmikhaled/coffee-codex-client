# Found on Google

## Problem

The day 1.0.0 went live, Google still described Coffee Codex as "a quiet library of modern coffee drinks" and called the site
"coffeecodex.my". It had no list of our pages, and asking for `robots.txt` or `sitemap.xml` gave it the home page.

## What changes

- `sitemap.xml` lists the home page, Recipes, the manifesto, the privacy page, every drink and every recipe, in both languages.
  Each build and each night write it again, together with the previews of spec 018.
- A drink near one area is not listed, because its page already names the page of the drink as the main one.
- `robots.txt` says where that list is, and keeps search engines out of Admin.
- The home page tells search engines the name of the site.
- If the list of drinks or recipes cannot be read, the build goes on with the pages it knows.

## Not included

Other search engines, and ads.
