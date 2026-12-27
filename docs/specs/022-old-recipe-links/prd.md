# Old Recipe Links

## Problem

Coffee Codex starts again without recipes, see [decision 11](https://github.com/helmikhaled/coffee-codex-service/blob/main/docs/adr/0011-start-without-recipes.md)
of the service. People have shared links to the 8 recipes of the first version, and those would end at "not found".

## What changes

- A link to one of the 8 recipes opens the page of the drink it made, in the language of the link.
- Back does not lead to the old link again.
- A recipe that exists always opens, so the links work as before if the recipes are ever put back.
- Any other recipe that does not exist still says so.
- While there are no recipes at all, the Recipes page asks for the first one, without filters and "Surprise Me".

## Not included

Previews in chat apps. An old link shows the general one.
