# Recipe Without Pictures

## Problem

A recipe without approved pictures started with a large empty box that said "No recipe images available". On a phone that box filled
the first screen, and the recipe looked broken.

## What changes

The recipe page leaves the picture out when there is none, and starts with the name of the recipe. On a wide screen the text uses the
room.

Since [spec 021 of the service](https://github.com/helmikhaled/coffee-codex-service/blob/main/docs/specs/021-pictures-until-approved/prd.md)
a live recipe keeps its pictures while new ones wait, so this is only for recipes that never had an approved one.

## Not included

The cards in the list of recipes. They keep their shape, so that the list stays even.
