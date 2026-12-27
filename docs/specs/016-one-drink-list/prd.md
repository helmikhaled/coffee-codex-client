# One Drink List

The rules and the API are in the service repository, `docs/specs/016-one-drink-list`.

## Scope

- **Log a cup** reads "iced oat dirty latte" as a dirty latte with two add-ons. They can also be chosen, or left out.
- **My list** shows them under the drink.
- **Share a recipe** asks which drink it makes, and up to two more.
- **Drink page** says in a few words what the drink is. The recipe that people rate best is the one that pours.
- **Recipe page** shows the rating from people who brewed it, once there are 3.
- **Glasses.** Each drink comes in one of seven: espresso cup, cup, kopitiam cup, small glass, tumbler, tall glass and coupe.

- **Every drink pours**, also without a recipe: its own colours and layers, in the order in which it is made. A flat white starts
  with espresso, a kopi with condensed milk. Some have ice, pearls, ice cream, cream, a slice of citrus or cocoa. The amounts of
  a recipe replace the usual ones. People who prefer less motion see the finished drink at once.

## Acceptance Criteria

- No two of the 48 drinks look the same.
- Choosing soy milk replaces oat milk.
- The add-ons stay closed until someone wants them, so logging a cup takes no longer than before.
- A remembered drink that left the list never leaves the home page empty.
- The amounts next to every glass are readable at 320 pixels.
