# 7.4 Figma ↔ output comparison
**Blocked:** the Figma file does not exist yet (step 2.6; guide `docs/design/06`). Until then the reference is the HTML comps (`design/pages`, 9 pages × fa/en; screenshots at 390/1440 in the optional design parts).

## Method (per page, per language, per breakpoint 390 / 1440)
1. Take `review:shots` image of the built page and the Figma frame (or comp screenshot) at the same width.
2. Compare in this order: layout grid & spacing → type scale/weights → colour tokens → imagery crops → states (hover/focus/empty) → motion.
3. Differences are either **fix code**, **fix design** (update Figma/comps), or **accepted** (write the reason). Never leave unlabelled.

## Result table (fill in)
| Page | fa 390 | fa 1440 | en 390 | en 1440 | Notes / decisions |
|---|---|---|---|---|---|
| Home | | | | | |
| Works list | | | | | |
| Work detail | | | | | |
| Architecture | | | | | |
| Explore | | | | | |
| Journal | | | | | |
| Gallery | | | | | |
| About / Contact | | | | | |
| 404 | | | | | |
Values: ✔ matches · △ accepted difference · ✘ to fix. Exit: no ✘; every △ explained. Pages added after the comps (Favourites, Privacy, architecture element, journal article) have no comp: review them against the Design System rules instead.
