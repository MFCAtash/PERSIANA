# 2.10 User test round 1 — kit
**Participants:** 3–5 (mix: Persian reader on phone, English reader on desktop, one keyboard/zoom user). **Prototype:** `design/prototype/index.html` + page comps. 20 min each. Needs real people — owner runs it.
## Script
Intro (2 min): "We test the site, not you. Think aloud." Consent to take notes (no recordings without written consent).
## Tasks
1. Find Persepolis and tell what period it belongs to. 2. Open the gallery, view the third image, read its credit, close it with the keyboard. 3. Use the map to find a work in the north. 4. Switch the language. 5. Find where to send a correction.
## Measure per task
Success (yes/partial/no) · time · errors · quote · severity (0–4). Post-task: "How confident were you?" (1–5). End: 3 words that describe the site (compare with Monumental / Measured / Luminous).
## Log
`docs/design/user-test/findings-template.csv`. Fix everything severity ≥3 before 2.11 closes; log the rest.

---

**Round 2** (after the round-1 fixes shipped) lives in `docs/design/user-test-2/`: a re-testable six-task plan
with success criteria (`tasks.csv`), protocol/script/consent, and a report + gate:
`python3 scripts/user-test-report.py [--gate]` → `docs/design/user-test-2/REPORT.md`. The gate refuses to pass
while any severity ≥3 issue is still open. It needs real people — no round-2 session has been run here.
