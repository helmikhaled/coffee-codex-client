# PRD - 013 Add a Cafe from a Google Link

# A) Problem Statement

A cafe that is missing has to be typed in. People usually have it open in Google already, so pasting the shared link should
fill in the form. The API side is in `docs/specs/013-add-cafe-from-link` of coffee-codex-service.

---

# B) Functional Requirements

- **Add a missing place** starts with a field for a Google link. Pasting a link reads it at once; a button does the same.
- The name, type and area are filled in, and the address when the link leads to one. The person checks them, corrects them and adds the place as before.
- When the link cannot be read, the page says so and the form can be filled in by hand.
- The cafe search ends with "Not listed? Add this place", which keeps what was typed.
- A Google link typed into a cafe search is carried to this page and read there.
- English and Malay.

---

# C) Acceptance Criteria

- Pasting the link for Coffee Stain in Bangsar fills in the name and the area Bangsar, and nothing is saved yet.
- After an unreadable link, everything typed so far is still there.
- It works on a phone 360 pixels wide without sideways scrolling, with a keyboard, and with a screen reader.
