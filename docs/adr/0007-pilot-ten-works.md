# ADR-0007: Pilot = the ten owner-supplied works
Status: accepted · Date: 2026-11-02 (decision D1, owner)
## Context
Roadmap v5 locked a different ten-work pilot (Persepolis, Pasargadae, Chogha Zanbil, Bisotun, Sasanian Fars, Naqsh-e Jahan, Sheikh Safi, Soltaniyeh, Lut, Hyrcanian). The owner then supplied ready Persian texts for ten works, six of which overlap, and decided those ten are the final criterion.
## Decision
The pilot is: Persepolis, Pasargadae, Chogha Zanbil, Bisotun, Takht-e Soleyman, Naqsh-e Jahan, Armenian Monastic Ensembles, Shushtar Hydraulic System, The Persian Garden, Hyrcanian Forests. The v5 pilot list is void. The four v5-only works (Sasanian Fars, Sheikh Safi, Soltaniyeh, Lut) move to post-MVP batches; the four new ones leave their old batches. Single source for pilot facts: `content/heritage/_pilot.yaml`.
## Consequences
+ Texts exist for every pilot work; Persepolis stays Hero and Vertical Slice. 9 cultural + 1 natural, so category filter shows only non-empty categories and adds period, province and single/serial facets. Three serial works (3, 9 and 17 components per the texts) need `heritage_components` and `ComponentsList` in v1.0.0; the Persian Garden is the second slice to test the serial pattern early. Fars cluster (Persepolis, Pasargadae, two gardens) needs marker offset or clustering; Hyrcanian is multi-province and transboundary (map shows the Iranian part only).
− Four works have no obvious "Islamic-medieval" companion to Naqsh-e Jahan, so Architecture periods are narrower until post-MVP batches; Qajar and desert become later period pages.
## Verification
`python3 scripts/pilot-status.py` lists the ten works; no work is `published` without `verified: true`; every `unesco_id` is confirmed against the official page before it replaces `unesco_id_candidate`.

## Amendments
- 2026-12-15: all ten candidate IDs confirmed against the official list pages (whc.unesco.org): property name, inscription year and criteria matched the per-text values for every work — persepolis 114 (1979, i/iii/vi), pasargadae 1106 (2004, i/ii/iii/iv), chogha-zanbil 113 (1979, iii/iv), bisotun 1222 (2006, ii/iii), takht-e-soleyman 1077 (2003, i/ii/iii/iv/vi), naqsh-e-jahan 115 (1979, i/v/vi, official name "Meidan Emam, Esfahan"), armenian-monastic-ensembles 1262 (2008, ii/iii/vi), shushtar-hydraulic-system 1315 (2009, i/ii/v), persian-garden 1372 (2011, i/ii/iii/iv/vi), hyrcanian-forests 1584 (2019, ix; boundary modified 2023, dossier 1584bis). `unesco_id` is now recorded in each `fa.draft.md` frontmatter (`unesco_id_verified: true` in `_pilot.yaml`); official coordinates were taken for the seven single-site works (`_geo.yaml` stays file-level unverified until the three serial properties get per-component points).
