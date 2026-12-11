# Font licences / مجوز فونت‌ها

| Font | Version | Licence | Reserved Font Name | Source |
|---|---|---|---|---|
| **Amiri** (Regular, Bold, Italic, Bold Italic) | 1.002 | SIL Open Font License 1.1 | none declared | https://github.com/aliftype/amiri |
| **Lateef** (Light … ExtraBold, 7 weights) | 4.400 | SIL Open Font License 1.1 | **"Lateef" and "SIL"** | https://software.sil.org/lateef/ |
| **Gulzar** (Nastaliq — the project's Persian face, Regular) | 1.000 | SIL Open Font License 1.1 | none declared | https://github.com/simoncozens/Gulzar |
| **EB Garamond** (English body, variable wght) | 1.001 | SIL Open Font License 1.1 | none declared | https://github.com/octaviopardo/EBGaramond12 |
| **Cormorant Garamond** (English display, variable wght) | 3.001 | SIL Open Font License 1.1 | none declared | https://github.com/CatharsisFonts/Cormorant |

The full licence texts are in `src/Amiri/OFL.txt`, `src/Lateef/OFL.txt`, `src/Gulzar/OFL.txt`, `src/EBGaramond/OFL.txt` and `src/CormorantGaramond/OFL.txt` and travel with every copy of the fonts (OFL condition 2).

## What this repo does with the fonts (and why it is OFL-compliant)
- **Amiri** has no Reserved Font Name, so the web files (`web/Amiri-*.woff`) are a **subset** (Persian + Arabic + Latin + punctuation; shaping features kept) and keep the name "Amiri". The licence text is shipped next to the files.
- **Gulzar** has no Reserved Font Name: the web files are a **subset** of the Persian + Latin set (`web/Gulzar-Regular.woff*`) and keep the name "Gulzar".
- **EB Garamond** and **Cormorant Garamond** have no Reserved Font Name: the variable TTFs are **subset** to the Latin set (wght axis kept) as `web/*-VF.woff*`, keeping their names.
- **Lateef** declares Reserved Font Names. Glyph data is therefore **not changed**: no subsetting, only a container conversion (TTF → WOFF/WOFF2). The unmodified TTFs are also kept as the last `src:` fallback in `fonts.css`.
  `size-adjust` in `@font-face` is a CSS rendering instruction, not a change to the font file, and the CSS alias is named **"Lateef Persiana"** only inside our stylesheet.
  If you ever want to edit or subset Lateef's glyphs, rename the result first (OFL condition 3) or ask the SIL authors.
- The fonts are not sold on their own; they are bundled with the website (OFL condition 1).
- Please have the owner double-check the container-conversion reading of the OFL for Lateef (OFL-FAQ). If in doubt, serve the original TTFs only (delete the `.woff*` lines from `fonts.css`).

## Attribution (for the site's credits / Privacy page)
"Amiri © 2010–2022 The Amiri Project Authors. Lateef © SIL International. Gulzar © 2021 The Gulzar Project Authors. EB Garamond © 2017 The EB Garamond Project Authors. Cormorant Garamond © 2015 The Cormorant Project Authors. All licensed under the SIL Open Font License 1.1."
