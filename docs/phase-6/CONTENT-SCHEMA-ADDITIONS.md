# Content additions (v0.14.0): timeline and video

## `meta.yaml` → `timeline:` (optional)
```yaml
timeline:
  - id: construction-begins        # slug
    label_fa: "حدود ۵۱۸ پ.م"        # big label; label_en/title_en/text_en optional (an event is hidden in a language without title+label)
    title_fa: "آغاز ساخت"
    text_fa: "..."
    source: "عنوان منبع"             # REQUIRED to be shown
    verified: true                  # REQUIRED to be shown
```
## `media.yaml` → `videos:` (optional, self-hosted only)
Files live in `content/heritage/<slug>/videos/`. Only `status: approved` is shown; `npm run sync` copies file, poster and captions.
```yaml
videos:
  - file_name: persepolis-tour.mp4   # .mp4 | .webm
    poster_file: persepolis-tour.jpg
    width: 1280
    height: 720
    title_fa: "..."
    author: ""            # with license + license_verified: true the credit is shown; otherwise "pending"
    license: ""
    license_verified: false
    captions_fa: persepolis-tour.fa.vtt   # without captions a visible notice is shown
    status: needs-review
```
