# Round-2 protocol

## Roles

- **Moderator** — reads `script.md`, never helps a task, asks “what are you thinking?” instead of “try the map”.
- **Notetaker** — fills `sessions.csv` live (or records timestamps and writes them up immediately after).
- **Owner (you)** — watches, decides the fixes and the go/no-go, signs `docs/design/SIGNOFF.md`.

If there is only one person, run the session and log after — but never leave the log until the next day.

## Setup (5 min, before the participant arrives)

- Device reset to the participant's device class; browser zoom and theme reset to default.
- Set the required language and theme per the matrix below, then **hide** the controls you are not testing.
- Have `script.md` and this file open on a second screen or on paper.
- Check the prototype loads offline: the map, the gallery lightbox and the language switch.

## Coverage matrix (vary it across participants)

| Participant | Device | Language | Theme | Notes |
|---|---|---|---|---|
| P1 | Phone | fa (RTL) | Dark Luxury | the default audience |
| P2 | Desktop | en (LTR) | Editorial | the English/print theme |
| P3 | Desktop | fa (RTL) | Editorial | theme ≠ language — proves they are independent |
| P4 | Keyboard only / 200% zoom | en | Dark Luxury | accessibility path |
| P5 | Phone | en | Dark Luxury | small screen, LTR |
| P6 (if any) | Desktop | any | any | someone who never saw round 1 |

Every task in `tasks.csv` should be reached by at least two participants; do not run all six on one device
class only.

## During a task

- Start the timer at the participant's **first action**, stop at their **answer** (not at your judgement).
- Record `success`: `yes` (found the answer), `partial` (found something, wrong or incomplete), `no` (stopped).
- Keep errors literal: “tapped the wrong pin”, “read the badge as a button”.
- Ask the post-task confidence (1–5) and copy the participant's own words into `quote`.
- **Do not** point, hover, or name the feature. If stuck past ~2× the task's `max_seconds`, mark `partial`
  and move on; the stall is the finding.

## After all sessions

1. De-duplicate findings into `sessions.csv` rows (one row per participant × task; a glaring bug can have
   the same `quote` repeated).
2. Assign `fix_owner` and `status` (`open`/`fixed`/`wontfix`). Severity ≥ 3 stays `open` until fixed.
3. Run `python3 scripts/user-test-report.py`. Read `REPORT.md`; disagree in the CSV, not in prose.
4. Only when `--gate` exits 0: update `docs/design/SIGNOFF.md` and the design gate note.

## Fairness rules

- The participant is never told which task “should” be easy; order tasks the same for everyone.
- A task that needs the moderator's hint is **not** a pass, even if the participant then succeeds.
- Record failures as faithfully as successes; a report with no `no` rows is a suspicious report.
