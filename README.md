# Coffee Codex

Coffee Codex helps people in Klang Valley find good coffee and make it at home: search cafes, log and rank every cup, and
follow or share recipes. Live at [www.coffeecodex.my](https://www.coffeecodex.my).

The goal of the project is not just the application itself, but to demonstrate a structured approach to **human-led, AI-driven development**.

This repository contains the **Angular frontend** of the system.

---

## From a Recipe Library to "Rank Every Cup"

![The home page asks where the best dirty latte in Klang Valley is, next to a glass of it](docs/home.jpg)

If you come from the blog, you know Coffee Codex as a small, curated library of recipes, open to invited people only:

- [When Code Is Cheap, Thinking Becomes the Bottleneck](https://www.rubberdux.dev/coffee-codex-when-code-is-cheap-thinking-becomes-the-bottleneck/), March 2026: the idea, and twelve specs before any code
- [Spec → Plan → Implement](https://www.rubberdux.dev/coffee-codex-spec-plan-implement-from-idea-to-execution/), April 2026: how each spec became a feature

Eleven of those specs are still here, as they were written. The twelfth, for recipes by admins only, made way for accounts for
everyone. In December 2026 the project got a wider goal: people who drink coffee help the
people who make it. So it now also finds cafes and ranks single cups, and anyone can take part. The
[build spec](https://github.com/helmikhaled/coffee-codex-service/blob/main/docs/SPEC.md) starts with that reason.

---

## Project Purpose

Coffee Codex is built as a practical experiment exploring a simple principle:

> Humans decide intent.  
> AI accelerates execution.

Instead of prompting AI directly to generate code, development follows a structured pipeline:

```

Vision → Architecture → Feature Specs → Plan → Implementation

```

The first commit of this repository intentionally contains **no code**.

It defines:

- product vision
- technical architecture
- feature specifications
- UI mockups

Implementation began only after these were defined.

---

## See a Spec Become a Feature

A small example to follow from start to finish is **adding a cafe from a Google link**. In both repositories, the spec was
written before any code:

1. The [API spec](https://github.com/helmikhaled/coffee-codex-service/tree/main/docs/specs/013-add-cafe-from-link) and the
   [page spec](docs/specs/013-add-cafe-from-link/prd.md) say what it does, its limits, and when it is done
2. The code: `src/app/features/cups/add-place-page.ts` here, and `GoogleLink.cs` in the API
3. The tests check the same acceptance criteria: `src/app/features/cups/cups-pages.spec.ts`

The [index of specs](docs/README.md) links every spec to its status, code and tests.

---

## Architecture

[The architecture of the app](docs/architecture.md) says how it is put together. The
[whole system](https://github.com/helmikhaled/coffee-codex-service/blob/main/docs/architecture.md) is described in
coffee-codex-service, with an ArchiMate model and decision records.

---

## Technology Stack

Frontend is built with:

- Angular 21
- Standalone Components
- Angular Signals
- Tailwind CSS

---

## Repository Structure

```

docs/
  README.md         where to start, and every spec with its status
  vision.md         where it began
  design.md         the first design, with mockups/
  architecture.md   how the app is put together
  specs/            one folder for each feature
src/app/            contracts, core, features, layout, shared
tools/              previews of links, icons and backgrounds

```

Each feature is defined as a **specification** before implementation.

Example:

```

002-recipe-listing
003-recipe-detail
004-image-carousel

```

These specs define scope and behavior before code is written.

---

## Development Philosophy

This project demonstrates **intent-driven development**.

Instead of:

```

idea → prompt → code

```

the workflow becomes:

```

idea
↓
product vision
↓
technical architecture
↓
feature PRDs
↓
AI-assisted implementation

```

The goal is to keep **humans in the driver seat**, with AI accelerating execution.

---

## Run It Locally

1. Start the API first and load its cafes: see the README of [coffee-codex-service](https://github.com/helmikhaled/coffee-codex-service#run-it-locally).
2. Run `npm ci`, then `npm start`, and open http://localhost:4201. Sign-in uses the separate "Coffee Codex Web (local)" app in Auth0, which only accepts that address.
3. Run the tests with `npm test`.

The plan for the "Rank Every Cup" revamp is in `docs/SPEC.md` of coffee-codex-service.

---

## Versioning

Commit messages follow [Conventional Commits](https://www.conventionalcommits.org/). On every push to `main`, the pipeline
runs the tests, works out the next semantic version from the commits, tags it (such as `v0.2.0`) and deploys it.

| Commit | Version change | Example |
| --- | --- | --- |
| `feat: ...` | minor | `feat: add cafe search` |
| `fix: ...` and anything else | patch | `fix: keep the menu open on tap` |
| `feat!: ...` or a `BREAKING CHANGE:` footer | major | `feat!: remove the old recipe API` |

What each version brought is in the [changelog](CHANGELOG.md). When a pull request is squashed, its title becomes the commit
message, so write the title the same way.
The deployed version is shown in the page footer. A local run shows "local".

---

## Related Repository

Backend API: [coffee-codex-service](https://github.com/helmikhaled/coffee-codex-service)

---

## License

The code and the documents are under the [MIT License](LICENSE): use them, change them, and keep the notice. The name Coffee Codex, its
logo, and photos of drinks, such as those in `docs/mockups`, are not part of it.

---

## Follow the Journey

The development process and thinking behind this project are documented in a series of posts on
[Rubber Dux](https://www.rubberdux.dev/author/helmikhaled/) exploring:

- turning ideas into structured systems
- human-led AI development
- spec-driven workflows

The repositories will evolve feature by feature.
