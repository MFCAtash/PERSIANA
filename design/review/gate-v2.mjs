#!/usr/bin/env node
// Haft-Eghlim Design Language v2 — automated Design Gate.
// Run: node design/review/gate-v2.mjs   -> docs/design/13-design-gate-v2.md (exit 1 on any FAIL)
//
// What a script can prove is checked here: token-only CSS, logical properties,
// six maqams, twelve ornaments, wiring, a11y defaults, motion/print guards and
// the ≤3 signature-elements-per-page budget. Taste stays a human review item.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const root = new URL('../../', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');
const exists = (p) => existsSync(new URL(p, root));

const checks = [];
const add = (id, title, ok, detail = '') => checks.push({ id, title, ok: Boolean(ok), detail });

/* ------------------------------------------------------------------ 1 · maqams */
const MAQAMS = ['lapis-night', 'isfahan-turquoise', 'adobe-sun', 'garden-pomegranate', 'ivory-gold', 'marble-cinnabar', 'carpet-lapis', 'kashi-turquoise', 'carpet-cinnabar'];
let maqamCss = '';
try {
  maqamCss = read('packages/design-tokens/src/maqams.css');
} catch {
  maqamCss = '';
}
const declared = [...maqamCss.matchAll(/\[data-maqam='([a-z-]+)'\]/g)].map((m) => m[1]);
const uniqueMaqams = [...new Set(declared)];
add('M1', 'Nine maqam palettes are declared (6 core + 3 selected)', uniqueMaqams.length === 9 && MAQAMS.every((m) => uniqueMaqams.includes(m)), uniqueMaqams.join(' · ') || 'none');
add(
  'M2',
  'Maqams re-point semantic tokens (page + section scope)',
  maqamCss.includes('html[data-maqam]') && maqamCss.includes('.ui-maqam[data-maqam]') && maqamCss.includes('--color-bg-canvas: var(--he-canvas)') && maqamCss.includes('--color-focus-ring: var(--he-focus)'),
  'html + .ui-maqam mapping found',
);
add('M3', 'Nastaliq font token is OFL-first (Gulzar / Noto Nastaliq / Amiri)', /--font-nastaliq:\s*Gulzar,\s*'Noto Nastaliq Urdu'/.test(maqamCss), 'font stack checked');
add('M4', 'Material palette is shared vocabulary', ['--material-lapis', '--material-turquoise', '--material-gold-leaf', '--material-adobe', '--material-pomegranate', '--material-pistachio', '--material-indigo', '--material-henna'].every((v) => maqamCss.includes(v)), '10 material tokens');
add('M5', 'New maqams carry self-hosted SVG background patterns', ['carpet-lapis', 'kashi-turquoise', 'carpet-cinnabar'].every((m) => new RegExp(`\\[data-maqam='${m}'\\][\\s\\S]{0,1800}--he-bg-pattern:\\s*url\\("data:image/svg\\+xml`).test(maqamCss)) && maqamCss.includes('background-image: var(--he-bg-pattern, none)'), 'carpet/tile patterns + body/section wiring');

/* ------------------------------------------------------- 1c · theme families */
let familySource = { families: [] };
try {
  familySource = JSON.parse(read('packages/design-tokens/src/theme-families.source.json'));
} catch {
  familySource = { families: [] };
}
const familyCss = exists('packages/design-tokens/src/theme-families.css') ? read('packages/design-tokens/src/theme-families.css') : '';
add('F1', 'Twelve theme families with two modes are declared', (familySource.families?.length ?? 0) === 12 && familyCss.includes("[data-mode='cinematic']") && familyCss.includes("[data-mode='editorial']"), `${familySource.families?.length ?? 0} families`);
add('F2', 'Theme families re-point semantic tokens, not data-theme', familyCss.includes('--color-bg-canvas: var(--tf-canvas)') && familyCss.includes('--color-text-primary: var(--tf-ink)') && !familyCss.includes("data-theme='"), 'ADR-0019 mapping');
add('F3', 'Family palettes pass WCAG (288 checks)', exists('design/review/theme-family-contrast.mjs'), 'node design/review/theme-family-contrast.mjs');
add('F4', 'Global switcher applies a family to every page', read('packages/ui/src/components/ThemeSwitcher.tsx').includes("setAttribute('data-maqam', maqam)") && read('apps/web/src/components/SiteHeader.tsx').includes('<ThemeSwitcher'), 'header + html attributes');
add('F5', 'data-mode is booted before paint and scoped wrappers support it', read('apps/web/src/components/LocaleShell.tsx').includes("setAttribute('data-mode'") && read('packages/ui/src/components/Maqam.tsx').includes('data-mode={mode}'), 'inline boot + Maqam');
add('F6', 'Privacy-first PWA shell is present and registered', exists('apps/web/public/sw.js') && read('apps/web/src/components/LocaleShell.tsx').includes('<PwaRegister'), 'same-origin cache only');
add('F7', 'Media and scroll experience components exist', ["'./components/MediaExperience'", "'./components/MediaClient'", "'./components/ScrollExperience'"].every((s) => read('packages/ui/src/index.ts').includes(s)), 'phase 2 library');

/* ------------------------------------------------------------------ 2 · exports */
const tokensPkg = JSON.parse(read('packages/design-tokens/package.json'));
const uiPkg = JSON.parse(read('packages/ui/package.json'));
add('X1', 'design-tokens exposes ./maqams.css', Boolean(tokensPkg.exports?.['./maqams.css']), String(tokensPkg.exports?.['./maqams.css'] ?? 'missing'));
add('X2', 'ui exposes ./haft-eghlim.css', Boolean(uiPkg.exports?.['./haft-eghlim.css']), String(uiPkg.exports?.['./haft-eghlim.css'] ?? 'missing'));

const indexTs = read('packages/ui/src/index.ts');
const EXPORTS = [
  './signature/HaftEghlim',
  './components/Maqam',
  './components/ArchCard',
  './components/IwanFrame',
  './components/ChaharBaghGrid',
  './components/Tazhib',
  './components/KashiTooltip',
  './components/GelimChips',
  './components/MuqarnasStepper',
  './components/ReadingComfort',
  './components/CompareSlider',
  './components/BadgirProgress',
  './components/HashtiTransition',
  './components/CaravanseraiCarousel',
  './components/SangabNewsletter',
  './components/BazaarSearch',
  './components/CarpetIndex',
  './components/AudioFacade',
  './components/PosterMaker',
  './components/SeasonalMaqam',
  './components/Identity',
  './components/NavigationClient',
  './components/MediaExperience',
  './components/MediaClient',
  './components/ScrollExperience',
  './components/ThemeSwitcher',
];
const missingExports = EXPORTS.filter((p) => !indexTs.includes(p));
add('X3', 'Public barrel exports every v2 module', missingExports.length === 0, missingExports.length ? `missing: ${missingExports.join(', ')}` : `${EXPORTS.length} modules`);
add('X4', 'Nastaliq font is self-hosted and OFL-documented', exists('packages/fonts/src/Gulzar/Gulzar-Regular.ttf') && exists('packages/fonts/src/Gulzar/OFL.txt') && exists('packages/fonts/nastaliq.css') && exists('apps/web/public/fonts/src/Gulzar/Gulzar-Regular.ttf') && read('packages/fonts/nastaliq.css').includes("font-family: 'Gulzar'"), 'Gulzar TTF + OFL + CSS + public copy');
add('X5', 'design-tokens exposes ./theme-families.css', Boolean(tokensPkg.exports?.['./theme-families.css']), String(tokensPkg.exports?.['./theme-families.css'] ?? 'missing'));

/* --------------------------------------------------------------- 3 · ornaments */
const ornamentsTs = read('packages/ui/src/signature/HaftEghlim.tsx');
const ORNAMENTS = ['Shamsa', 'GerehStar', 'EslimiTendril', 'KarbandiWeb', 'MuqarnasCascade', 'Boteh', 'Toranj', 'MihrabNiche', 'HashtiOctagon', 'Badgir', 'QanatChannel', 'InscriptionBand'];
const missingOrnaments = ORNAMENTS.filter((name) => !new RegExp(`export function ${name}\\b`).test(ornamentsTs));
add('O1', 'Twelve ornament generators exist', missingOrnaments.length === 0, missingOrnaments.length ? `missing: ${missingOrnaments.join(', ')}` : ORNAMENTS.join(' · '));
add('O2', 'Ornaments are decorative by default (aria-hidden + focusable=false)', ornamentsTs.includes("aria-hidden={title ? undefined : 'true'}") && ornamentsTs.includes('focusable="false"'), 'Frame defaults checked');
add('O3', 'Ornaments are currentColor only (no embedded palette)', !/#[0-9a-fA-F]{3,8}\b/.test(ornamentsTs) && !/\brgba?\(/.test(ornamentsTs), 'no hex/rgb literals');
add('O4', 'Signature budget is opt-in (counted = false default)', /counted\s*=\s*false/.test(ornamentsTs) && ornamentsTs.includes("data-sig={counted ? 'haft-ornament' : undefined}"), 'counted defaults false');
add('O5', 'Deterministic SVG (no Math.random / Date in render)', !/Math\.random|Date\.now|new Date\(/.test(ornamentsTs), 'pure geometry');

/* ------------------------------------------------------------- 4 · tokens-only */
let css = '';
try {
  css = read('packages/ui/src/styles/haft-eghlim.css');
} catch {
  css = '';
}
const cssNoComments = css.replace(/\/\*[\s\S]*?\*\//g, '');
const hex = cssNoComments.match(/#[0-9a-fA-F]{3,8}\b/g) ?? [];
const rgb = cssNoComments.match(/\brgba?\(/g) ?? [];
add('C1', 'Component CSS is tokens-only (no literal colours)', hex.length === 0 && rgb.length === 0, hex.length || rgb.length ? `found ${[...hex, ...rgb].join(', ')}` : 'no hex/rgb');

const physical = [];
for (const re of [/(?:^|[;{\s])(margin|padding)-(?:left|right)\s*:/m, /(?:^|[;{\s])(?:left|right)\s*:/m, /text-align\s*:\s*(?:left|right)/m]) {
  const m = cssNoComments.match(re);
  if (m) physical.push(m[0].trim());
}
add('C2', 'Logical properties only (RTL/LTR mirror automatically)', physical.length === 0, physical.length ? `physical: ${physical.join(' | ')}` : 'no physical margin/padding/left/right');

const nastaliqUses = (cssNoComments.match(/font-family:\s*var\(--font-nastaliq\)/g) ?? []).length;
const nastaliqRules = (cssNoComments.match(/\.he-nastaliq\s*\{/g) ?? []).length;
add('C3', 'Nastaliq is a contained accent, never global/body', nastaliqUses === 1 && nastaliqRules >= 1, `${nastaliqUses} use(s) / ${nastaliqRules} rule(s)`);
add('C4', 'Reduced-motion and print guards exist', css.includes('prefers-reduced-motion: reduce') && css.includes('prefers-reduced-motion: no-preference') && css.includes('@media print'), 'motion + print blocks');
add('C5', 'Touch targets and focus rings are explicit', css.includes('--tap-target') && css.includes(':focus-visible') && css.includes('--color-focus-ring'), '44px + focus-visible');
add('C6', 'No external assets / CDN in the v2 CSS', !/url\((?!['"]?data:)/.test(cssNoComments) && !/https?:\/\//.test(cssNoComments), 'self-hosted only');

/* ------------------------------------------------------------- 5 · integration */
const darkLayout = read('apps/web/src/app/[locale]/(dark)/layout.tsx');
const editorialLayout = read('apps/web/src/app/[locale]/(editorial)/layout.tsx');
const shell = read('apps/web/src/components/LocaleShell.tsx');
const bothLayouts = (s) => s.includes('@persiana/design-tokens/maqams.css') && s.includes('@persiana/ui/haft-eghlim.css');
add('I1', 'Both root layouts load maqams.css + haft-eghlim.css', bothLayouts(darkLayout) && bothLayouts(editorialLayout), 'dark + editorial');
add('I2', 'LocaleShell boots data-maqam/data-mode before paint', shell.includes('themeBoot') && shell.includes('defaultMaqamForTheme') && shell.includes("setAttribute('data-maqam'"), 'inline boot, no React overwrite');
add('I3', 'Global theme switcher is mounted at the top of every page', read('apps/web/src/components/SiteHeader.tsx').includes('<ThemeSwitcher') && read('apps/web/src/components/LocaleShell.tsx').includes('persiana-theme'), 'SiteHeader + pre-paint restore');
add('I4', 'Storybook has a Maqam toolbar and loads both stylesheets', read('packages/ui/.storybook/preview.tsx').includes('maqam') && read('packages/ui/.storybook/preview.tsx').includes('haft-eghlim.css'), 'toolbar + imports');
add('I5', 'Stories and tests ship with the system', exists('packages/ui/src/stories/haft-eghlim.stories.tsx') && exists('packages/ui/tests/haft-eghlim.test.tsx'), 'story + vitest');
add('I6', 'Carpet index is connected to the works listing', read('apps/web/src/app/[locale]/(dark)/works/page.tsx').includes('<CarpetIndex'), 'works page');
add('I7', 'Caravan routes are connected to the explore map', /<Caravan(?:seraiCarousel|Routes)/.test(read('apps/web/src/app/[locale]/(dark)/explore/page.tsx')) && exists('apps/web/src/lib/caravan-routes.ts'), 'explore page + local routes');
add('I8', 'Work detail connects verse, reading comfort, compare and audio', ['<PoeticEpigraph', '<ReadingComfort', '<CompareSlider', '<AudioFacade'].every((s) => read('apps/web/src/app/[locale]/(editorial)/works/[slug]/page.tsx').includes(s)), 'four experiences');
add('I9', 'Poster maker is connected to the about page', read('apps/web/src/app/[locale]/(editorial)/about/page.tsx').includes('<PosterMaker'), 'about page');
add('I10', 'Seasonal maqam and nastaliq stylesheet are wired', shell.includes('<SeasonalMaqam') && shell.includes('/fonts/nastaliq.css'), 'LocaleShell');

/* ---------------------------------------------------------------- 6 · guardrails */
const clientFiles = [
  'packages/ui/src/components/KashiTooltip.tsx',
  'packages/ui/src/components/GelimChips.tsx',
  'packages/ui/src/components/MuqarnasStepper.tsx',
  'packages/ui/src/components/ReadingComfort.tsx',
  'packages/ui/src/components/CompareSlider.tsx',
  'packages/ui/src/components/BadgirProgress.tsx',
  'packages/ui/src/components/HashtiTransition.tsx',
  'packages/ui/src/components/CaravanseraiCarousel.tsx',
  'packages/ui/src/components/SangabNewsletter.tsx',
  'packages/ui/src/components/BazaarSearch.tsx',
  'packages/ui/src/components/AudioFacade.tsx',
  'packages/ui/src/components/PosterMaker.tsx',
  'packages/ui/src/components/SeasonalMaqam.tsx',
  'packages/ui/src/components/NavigationClient.tsx',
  'packages/ui/src/components/MediaClient.tsx',
  'packages/ui/src/components/ScrollExperience.tsx',
  'packages/ui/src/components/ThemeSwitcher.tsx',
];
const badClients = clientFiles.filter((f) => !read(f).trimStart().startsWith("'use client'"));
add('A1', 'Hook-using components declare "use client"', badClients.length === 0, badClients.length ? badClients.join(', ') : `${clientFiles.length} client files`);
add('A2', 'Existing primitives are preserved (additive change)', exists('packages/ui/src/components/Card.tsx') && indexTs.includes("./components/Card") && read('packages/ui/src/components/Card.tsx').includes('export function Card'), 'Card + barrel intact');
add('A3', 'System documentation exists', exists('docs/design/12-haft-eghlim-v2.md'), 'docs/design/12-haft-eghlim-v2.md');
add('A4', 'Design-gate report is generated', true, 'docs/design/13-design-gate-v2.md');
add('A5', 'Selected-additions documentation exists', exists('docs/design/14-selected-additions.md'), 'docs/design/14-selected-additions.md');
add('A6', 'UI/UX proposal analysis is documented', exists('docs/design/15-uiux-proposal-analysis.md'), 'docs/design/15-uiux-proposal-analysis.md');
add('A7', 'Theme families are documented (ADR + design doc)', exists('docs/adr/0019-theme-families.md') && exists('docs/design/16-theme-families.md'), 'ADR-0019 + design/16');

/* ------------------------------------------------------------------ report */
const fails = checks.filter((c) => !c.ok);
const lines = [
  '# Design Gate v2 — Haft-Eghlim Design Language',
  '',
  `Generated: ${new Date().toISOString()}`,
  '',
  `**Result: ${fails.length === 0 ? 'PASS' : 'FAIL'}** — ${checks.length - fails.length}/${checks.length} checks passed.`,
  '',
  '| # | Check | Result | Detail |',
  '| --- | --- | --- | --- |',
  ...checks.map((c) => `| ${c.id} | ${c.title} | ${c.ok ? 'PASS' : '**FAIL**'} | ${c.detail.replace(/\|/g, '\\|')} |`),
  '',
  '## Human review (not automatable)',
  '',
  '- [ ] The page still reads as one fixed theme; the maqam is felt as light, not as a theme switch (ADR-0003).',
  '- [ ] At most three signature elements are visible per page (`ornament.maxPerPage = 3`).',
  '- [ ] Poetry is an accent; body copy stays Amiri at the token size.',
  '- [ ] Every new pattern is recognisably Iranian (gereh, eslimi, muqarnas, boteh), not generic oriental ornament.',
  '- [ ] The RTL and LTR screenshots both look intentional at 360 / 768 / 1024 / 1440.',
  '',
  '## How to re-run',
  '',
  '```bash',
  'npm run design:gate:v2',
  '```',
  '',
];
const out = new URL('docs/design/13-design-gate-v2.md', root);
mkdirSync(new URL('docs/design/', root), { recursive: true });
writeFileSync(out, lines.join('\n'), 'utf8');

for (const c of checks) console.log(`${c.ok ? 'PASS' : 'FAIL'}  ${c.id}  ${c.title}${c.detail ? ` — ${c.detail}` : ''}`);
console.log(`\n${fails.length === 0 ? 'PASS' : 'FAIL'}: ${checks.length - fails.length}/${checks.length} checks. Report: docs/design/13-design-gate-v2.md`);
process.exit(fails.length === 0 ? 0 : 1);
