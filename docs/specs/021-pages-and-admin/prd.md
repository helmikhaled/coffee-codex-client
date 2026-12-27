# Pages and One Admin

## Problem

Long lists only grew, and "Load More" lost your place. Reviewing lived outside Admin, so a moderator jumped between pages without a way back. My recipes were hidden in Settings. The list of people stopped at the newest 50.

## What changes

- **Pages.** Every list has the same page numbers under it: recipes (8 at a time), my list (10), my recipes (10), and in Admin the recipes to review (5), reports (10), new accounts (10), menus (15) and people (20). One page shows no numbers.
- **The page is in the address** (`?page=2`), so Back, a reload and a shared link lead to the same place. A new filter or search starts at page 1. A page past the end shows the last one.
- **One Admin.** Reviewing recipes, reports, new accounts, menus, cafes and people are tabs of `/admin`, always in sight. Moderators see the first four, admins see all. Old `/mod` links lead to the right tab.
- **Account menu.** My recipes, Settings and, for moderators and admins, Admin. The shortcut to reviewing is gone.
- **My recipes** has a page of its own at `/my-recipes`, in both languages.
- A moderator who changes a recipe of someone else gets a link back to the review.
- Deleting an account still offers to leave live recipes behind, also when we could not find out whether there are any.

## Where the cutting happens

The API cuts recipes and people (`GET /admin/users?search=&page=&pageSize=`), which can grow without end. The other lists are short or needed in full, such as your own ranking, so the app cuts them.
