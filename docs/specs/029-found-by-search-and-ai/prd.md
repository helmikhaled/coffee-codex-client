# Found by Search and AI

## Problem

A page was empty until its JavaScript had run. Google runs it, but most AI crawlers do not, so they saw a title and nothing else. All
drinks shared one description, and so did all recipes. Only 8 of the 48 drinks had a link that leads to them. An address that does
not exist showed an empty page that looked real to a search engine.

## What changes

- **Finished pages.** The build makes the home page, Recipes, All drinks, every drink, every recipe, the manifesto and the privacy
  page, in both languages. They hold the same words as the app shows. The build of each night makes them again.
- **A title and a description for each page**, which also name its version in the other language. They change with the page while
  someone moves through the app.
- **Recipes as data.** Each recipe says its photo, time, ingredients, steps and rating in the words of schema.org, so that a search
  engine can show them. There is no rating below 3 people.
- **All drinks**, a page with a link to every drink. The footer leads to it.
- **Pages that are not for search engines say so**: Admin, the lists of a person, the forms, and an address that does not exist. The
  last one has a page of its own now, with a way home.
- **The list for search engines has a day for each page**, which moves only when the words on the page change. `pages.json` remembers
  them.
- If a page cannot be made, the build stops, and the site that is live stays as it is. This replaces the rule of
  [023](../023-found-on-google/prd.md) that the build goes on.

## How a finished page becomes the app

Angular can take over a finished page, which it calls hydration. It needs the first look of the app to be the same as the page, and
ours often differs: a drink and an area are remembered on the device, someone is signed in, and the cafes are from last night.

So the finished page stays on the screen while the app loads its own behind it, for up to 4 seconds, and then they change places.
Someone who asked for something else, such as a filter, or who has a drink or an area of their own on the home page, does not see an
answer that is not theirs first.

## Drinks near one area

There are thousands of these pages, for links that people share. They stay as they were: a title and a picture, with the page of the
drink named as the main one. With their words they would not fit in the free plan of the host.

## Not included

- Guides that explain a drink, pages of cafes, and rankings as data. They come later.
- `llms.txt`. Google says that its AI answers do not need it.
- Bing, which can take over the site from Google Search Console once this is live.
