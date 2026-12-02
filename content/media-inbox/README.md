# Media inbox
Drop photos here named `{slug}__{role}__{nn}.jpg` (slugs: see `content/heritage/_pilot.yaml`; roles: hero, portrait, overview, detail, interior, context, component-<n>).
Optional `credits.csv` columns: file_name,source_url,author,license,license_version,attribution_text,alt_fa,alt_en,notes
Allowed licences: CC0, PD, CC BY, CC BY-SA, own-photo, written-agreement. Run `python3 scripts/media-intake.py` (dry run), then add `--commit`.
Originals move to `content/media-originals/{slug}/` (consider Git LFS or keeping them outside Git).
