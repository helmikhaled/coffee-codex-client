# Start at the Top

## Problem

A link in the footer opened the new page, but the view stayed down where the footer was. People saw the end of the manifesto, or the
middle of the form for a cup, and not its start.

## What changes

- A new page starts at its top, wherever the link was.
- Going back returns to where the page was. A list can take a moment to load, so the app waits up to 3 seconds for the page to be long
  enough, unless the person scrolls first.
- A filter, a search or a sort on the same page keeps its place, as before.
- On the page of a drink, the arrows to the next drink and the choice of an area keep their place too, so the arrows stay under the
  finger.

## Why not the setting of the router

The router can go to the top after each step, but it counts a filter as a step, so the list would jump on each choice. It also
returns to a place only once, which stops short on a page that is still loading.
