# Sitemap, URL structure and i18n

## Locales
/fa/... (RTL, default) and /en/... (LTR). Separate slug per language, hreflang + canonical on every
page, x-default → /fa. Root "/" redirects by Accept-Language, then cookie.

## Sitemap (MVP)
Home · Heritage (All; Cultural/Natural/Intangible/Tentative; Details) · Explore Iran (Map, Provinces)
· Architecture (Historical Periods, Architectural Elements) · Journal · Media Gallery · About · Contact
· Privacy · 404/500/Loading. "Virtual Experience" is not shown (v2).

## URL patterns (proposal — TODO(you): confirm slugs)
| Page | fa | en |
|---|---|---|
| Home | /fa | /en |
| Heritage list | /fa/miras | /en/heritage |
| Heritage detail | /fa/miras/takht-e-jamshid | /en/heritage/persepolis |
| Category filter | /fa/miras?category=cultural | /en/heritage?category=cultural |
| Explore | /fa/kavosh-iran | /en/explore |
| Architecture period | /fa/memari/dore/hakhamaneshi | /en/architecture/period/achaemenid |
| Architecture element | /fa/memari/onsor/moqarnas | /en/architecture/element/muqarnas |
| Journal article | /fa/majale/<slug> | /en/journal/<slug> |
| Gallery | /fa/gallery | /en/gallery |
Rules: lowercase ASCII slugs, hyphen-separated. The folder name in content/heritage/{slug} is the English
canonical slug; localized slugs live in frontmatter (slug_fa, slug_en).

## Filters (nuqs, all in the URL)
category, province, period, style, q, sort (name|year|relevance), page

## Page inventory and theme (ADR-0003)
| Page | Theme |
|---|---|
| Home (Hero), Heritage list, Explore, Gallery, 404/500/Loading | Dark Luxury |
| Heritage detail, Architecture, Journal, About, Contact, Privacy | Editorial |

## Breadcrumbs and internal links
Breadcrumb on all inner pages (BreadcrumbList JSON-LD). Detail pages end with related works
(same period / style / province).

## SEO
Sitemap per locale, robots.txt, OG image per work, structured data: Place / Article / BreadcrumbList.

## Pilot URL slugs (proposal for the ten works, roadmap v6)
| Folder (canonical) | slug_fa | slug_en |
|---|---|---|
| persepolis | takht-e-jamshid | persepolis |
| pasargadae | pasargad | pasargadae |
| chogha-zanbil | choghazanbil | chogha-zanbil |
| bisotun | bistoon | bisotun |
| takht-e-soleyman | takht-e-soleyman | takht-e-soleyman |
| naqsh-e-jahan | naghsh-e-jahan | naqsh-e-jahan |
| armenian-monastic-ensembles | armenian-churches | armenian-monastic-ensembles |
| shushtar-hydraulic-system | shushtar-abi | shushtar-hydraulic-system |
| persian-garden | bagh-irani | persian-garden |
| hyrcanian-forests | jangalha-ye-hyrkani | hyrcanian-forests |
MVP filter notes: the category filter lists only non-empty categories with counts (cultural 9, natural 1); add facet `type=single|serial`. Architecture periods in MVP: Elamite, Achaemenid, Sasanian, Ilkhanid (layer), Safavid, Zand-Qajar (gardens).
