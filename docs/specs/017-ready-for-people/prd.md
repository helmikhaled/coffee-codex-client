# Ready for People

The rules and the API are in the service repository, `docs/specs/017-ready-for-people`.

## Scope

- **One look.** Recipes, My list, Log a cup, search, settings and the forms look like the home page: large words, lines to
  write on, round buttons, no boxes. A drink fills the glass and colours the page.
- **Quick notes.** After rating a cup, up to 4 taps such as "too sweet" or "smooth". What fits the rating comes first.
- **No score for a cafe.** Search finds cafes. Only drinks have scores.
- **Manifesto** at `/manifesto` and **privacy** at `/privacy`, in English and Malay, linked at the bottom of every page.
- **Delete my account** in the settings. It asks once more, and offers to leave live recipes without a name.
- **Report a problem** on every recipe and every cafe in the search. Moderators decide at `/admin/reports`.
- **A smaller first download.** The sign-in library and the Malay texts load when someone needs them.

## Acceptance Criteria

- Logging a cup takes no more steps than before. Quick notes can be left out.
- "Too strong" and "too weak" cannot both be chosen, nor "too hot" and "not hot enough".
- Someone who is still signed in from an earlier visit stays signed in.
- Someone who is not signed in never downloads the sign-in library before they need it.
- After deleting an account, this device keeps none of its cups, and the person is signed out.
- Nobody, moderators included, sees who sent a report.
- Every page works at 320 pixels, in light and dark, with readable contrast.
