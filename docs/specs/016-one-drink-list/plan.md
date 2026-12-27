# One Drink List Plan

- `readDrink` finds the drink and the add-ons in typed text, with the words from `GET /add-ons`.
- `glass-look.ts` holds the seven shapes as a few numbers each. `drink-glass.ts` draws the outline from them, so the liquid,
  ice and marks follow any shape.
- `drink-styles.ts` has one entry for each drink on the list: glass, colours, layers and toppings. A drink added to the list
  needs one too, and looks like a latte until then.
- It is drawn as SVG instead of GIF files, so it stays sharp, needs no download and can follow the steps of a recipe.
