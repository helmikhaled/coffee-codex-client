# Who Serves It Plan

- `features/find/glass-look.ts` turns a drink and its recipe into colours and amounts. `drink-glass.ts` draws and pours them in SVG.
- `drink.store.ts` loads the cafes and the recipe of one drink, for the home page and the drink page.
- `where.service.ts` keeps the area or position. `drink-pick.ts` and `area-pick.ts` are the words in the question, with a native list.
- `drink-answer.ts` has the cafes, the question about a cafe, and rating a cup. The recipe page uses it too.
- Each drink sets `--tint` for the page. The dark theme mixes it into a dark colour.
