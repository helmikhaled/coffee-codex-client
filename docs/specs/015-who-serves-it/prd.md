# Who Serves It

## Purpose

The home page asks one question, "Where's the best dirty latte near Bangsar?", and answers it. The drink and the area in the
question are the controls. Everything else on the page follows from the answer: rate a cup, make the drink, see what others had.

## Rules

- The home page has the question, a glass that fills with the drink, the answer, a way to rate a cup, the recipe and what people
  logged last, in that order. The recipe library is at `/recipes`. Older links to the home page with a search or filter go there.
- The glass shows the amounts of the recipe. For a drink without a recipe it shows no amounts.
- Each cafe says how we know that it serves the drink: ratings, the last cup, people who say so, or its menu.
- Without a rated cafe, the page says that there is no winner yet. Three small cups show how close a cafe is to a score.
- Cafes that may serve the drink are never listed as an answer. They are a question: "Been there? Do they serve it?"
- Rating a cup needs two taps, the reaction and the cafe. It works without an account, as before.
- The position is asked for only after choosing "Near me", and is not stored. The area and the drink are remembered on the device.
- Moving parts stand still for people who asked their device for less motion.
- Moderators tick the drinks on the menu of a chain or cafe at `/admin/menus`.

## Acceptance Criteria

- The question, the glass and the first cafe show on a phone without scrolling sideways, from 320 px wide.
- Tapping a step on the drink page pours that step.
- Everything works in English and Malay, light and dark, and with a keyboard.
