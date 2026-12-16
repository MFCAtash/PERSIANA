// Pure helpers for scripts/figma-handoff.mjs — validate the Figma handoff and render its checklist.
//
// The repository cannot ship a .fig binary, so the handoff is: machine-readable tokens (which this
// validator can prove are internally consistent) + a human checklist (which a machine cannot prove).
// Keeping the two apart is the point: `validate()` only claims what a machine may claim — no dangling
// alias, no mode gap, no malformed hex — and the rendered checklist stays honest about the craft.
import { readFileSync } from 'node:fs';

/** Collections that MUST exist, matching docs/design/06-figma-build-guide.md and design/figma/README.md. */
export const REQUIRED_COLLECTIONS = ['Primitives', 'Theme', 'Spacing', 'Radius', 'Typography', 'Motion', 'Breakpoints'];

/** Components the library must contain, from docs/design/05-components.md (base + v1.1 extension). */
export const COMPONENTS = [
  'Button', 'Badge', 'Filter chip', 'Header nav', 'HeritageCard', 'Footer', 'Lightbox',
  'Input', 'Breadcrumb', 'Facts box', 'Pull quote', 'TOC', 'Timeline', 'Map pin', 'Gallery tile',
  'Note', 'Hero arch frame', 'Card (arch crop)',
];

/** Pages the file must contain, in order. */
export const PAGES = ['Cover', 'Foundations', 'Brand', 'SVG Library', 'Components', 'Patterns (Hero, Listing)', 'Pages'];

const HEX = /^#[0-9A-F]{6}([0-9A-F]{2})?$/; // 6 or 8 digit uppercase hex, as the build emits

const isAlias = (value) => value !== null && typeof value === 'object' && typeof value.alias === 'string';

/** Inventory of one collection: how many variables and of which type. */
export function collectionStats(collection) {
  const variables = collection.variables ?? [];
  const byType = (type) => variables.filter((v) => v.type === type).length;
  return { name: collection.name, modes: collection.modes ?? [], variables: variables.length, color: byType('COLOR'), float: byType('FLOAT'), string: byType('STRING') };
}

/**
 * Validates the token document and its sibling artefacts. Returns errors (must fix) and warnings
 * (worth a look), plus the stats the checklist renders. Never throws on bad input.
 */
export function validate({ variables = {}, tokensStudio = {}, manifest = {}, pluginSource = '', pluginExists = true } = {}) {
  const errors = [];
  const warnings = [];
  const collections = Array.isArray(variables.collections) ? variables.collections : [];
  const byName = new Map(collections.map((c) => [c.name, c]));
  const list = (name) => byName.get(name)?.variables ?? [];
  const primitiveNames = new Set(list('Primitives').map((v) => v.name));

  for (const required of REQUIRED_COLLECTIONS) {
    if (!byName.has(required)) errors.push(`missing collection: ${required}`);
  }
  if (errors.length === 0) {
    // Primitives must be a single "Value" mode; Theme and Typography must carry their two modes.
    const expectModes = { Primitives: ['Value'], Theme: ['Dark Luxury', 'Editorial'], Typography: ['Mobile', 'Desktop'] };
    for (const [name, modes] of Object.entries(expectModes)) {
      const actual = byName.get(name).modes ?? [];
      if (JSON.stringify(actual) !== JSON.stringify(modes)) errors.push(`${name} modes are [${actual.join(', ')}], expected [${modes.join(', ')}]`);
    }
  }

  let dualMode = 0;
  let aliases = 0;
  for (const collection of collections) {
    const seen = new Set();
    const modes = collection.modes ?? [];
    for (const variable of collection.variables ?? []) {
      const id = `${collection.name}::${variable.name}`;
      if (seen.has(variable.name)) errors.push(`duplicate variable: ${id}`);
      seen.add(variable.name);
      const values = variable.values ?? {};
      for (const mode of modes) {
        if (!(mode in values)) errors.push(`missing value for mode '${mode}': ${id}`);
      }
      for (const [mode, value] of Object.entries(values)) {
        if (!modes.includes(mode)) errors.push(`value for undeclared mode '${mode}': ${id}`);
        if (variable.type === 'COLOR') {
          if (typeof value === 'string') {
            if (!HEX.test(value)) errors.push(`malformed colour '${value}': ${id}`);
          } else if (isAlias(value)) {
            aliases++;
            if (!primitiveNames.has(value.alias)) errors.push(`dangling alias '${value.alias}': ${id}`);
          } else {
            errors.push(`unrecognised colour value: ${id}`);
          }
        } else if (variable.type === 'FLOAT') {
          if (typeof value !== 'number' || !Number.isFinite(value)) errors.push(`non-numeric FLOAT '${String(value)}': ${id}`);
        } else if (variable.type === 'STRING') {
          if (typeof value !== 'string' || value.trim() === '') errors.push(`empty STRING: ${id}`);
        } else {
          warnings.push(`unknown variable type '${variable.type}': ${id}`);
        }
      }
      if (modes.length === 2 && modes.every((m) => m in values)) dualMode++;
    }
  }

  // Tokens Studio export must carry the same theme names and the three expected sets.
  const themeModes = (byName.get('Theme')?.modes ?? []).slice().sort();
  const tsThemes = (tokensStudio.$themes ?? []).map((t) => t.name).sort();
  if (tsThemes.length === 0) warnings.push('tokens-studio.json has no $themes; Tokens Studio route A would lose its themes');
  else if (JSON.stringify(tsThemes) !== JSON.stringify(themeModes)) warnings.push(`theme names differ: figma-variables [${themeModes.join(', ')}] vs tokens-studio [${tsThemes.join(', ')}]`);
  const tsSets = [...new Set((tokensStudio.$themes ?? []).flatMap((theme) => Object.keys(theme.selectedTokenSets ?? {})))];
  for (const set of ['global', 'dark', 'editorial']) {
    if (!Object.prototype.hasOwnProperty.call(tokensStudio, set)) warnings.push(`tokens-studio.json is missing the '${set}' set`);
  }
  if (tsSets.length && !['global', 'dark', 'editorial'].every((s) => tsSets.includes(s))) warnings.push(`Tokens Studio themes do not select all sets (have: ${tsSets.join(', ')})`);

  // Plugin sanity: it must run on figma, be self-contained (no network) and reference an existing main.
  if (manifest.name !== 'PERSIANA Variables Import') warnings.push(`unexpected plugin name '${manifest.name}'`);
  if (manifest.api !== '1.0.0') warnings.push(`unexpected plugin api '${manifest.api}'`);
  if (!Array.isArray(manifest.editorType) || !manifest.editorType.includes('figma')) errors.push('plugin manifest must target the figma editor');
  const main = manifest.main ?? '';
  if (!main || !main.endsWith('.js')) errors.push(`plugin main is not a .js file: '${main}'`);
  if (!pluginExists) errors.push(`plugin main '${main}' does not exist next to the manifest`);
  const domains = manifest.networkAccess?.allowedDomains ?? [];
  if (JSON.stringify(domains) !== JSON.stringify(['none'])) warnings.push(`plugin requests network access: [${domains.join(', ')}] (expected ["none"])`);
  if (typeof pluginSource === 'string' && pluginSource && variables.version && !pluginSource.includes(`"version":"${variables.version}"`)) {
    warnings.push(`plugin code.js is not at version ${variables.version}; regenerate with npm run tokens:build`);
  }

  const ok = errors.length === 0;
  return {
    ok,
    errors,
    warnings,
    version: variables.version ?? '—',
    stats: {
      collections: collections.length,
      variables: collections.reduce((sum, c) => sum + (c.variables?.length ?? 0), 0),
      primitives: primitiveNames.size,
      aliases,
      dualMode,
      perCollection: collections.map(collectionStats),
    },
  };
}

/** The human checklist: what the designer builds and the reviewer signs. */
export function handoffMarkdown(report) {
  const { stats } = report;
  const status = report.ok ? '✅ ساختار توکن‌ها سالم است' : `⛔ ${report.errors.length} خطای ساختاری`;
  const lines = [
    '# تحویل Figma ↔ کد — چک‌لیست (تولید خودکار)',
    '',
    `تولید با \`npm run figma:handoff\`. نسخهٔ توکن‌ها: **${report.version}** · وضعیت: **${status}**.`,
    '',
    'این سند دو بخش دارد که باید از هم جدا بمانند: **آنچه ماشین می‌تواند اثبات کند** (سالم‌بودن توکن‌ها و',
    'هم‌خوانی پلاگین) و **آنچه فقط انسان می‌تواند تأیید کند** (صنعت بصری). هرگز با «تولید شد» جای دومی را پر نکنید.',
    '',
    '## ۱. توکن‌ها (اثبات‌شده ماشینی)',
    '',
    `**${stats.collections}** مجموعه · **${stats.variables}** متغیر · ${stats.primitives} رنگ پایه · ` +
      `${stats.aliases} ارجاع (alias) · ${stats.dualMode} متغیر دومُدی.`,
    '',
    '| مجموعه | حالت‌ها | متغیر | رنگ | عدد | متن |',
    '|---|---|---|---|---|---|',
  ];
  for (const c of stats.perCollection) lines.push(`| ${c.name} | ${c.modes.join(' / ')} | ${c.variables} | ${c.color} | ${c.float} | ${c.string} |`);

  if (report.errors.length) lines.push('', '**خطاها (باید رفع شود):**', ...report.errors.map((e) => `- ⛔ ${e}`));
  if (report.warnings.length) lines.push('', '**هشدارها (نگاه کنید):**', ...report.warnings.map((w) => `- ⚠️ ${w}`));

  lines.push(
    '',
    '## ۲. ورود توکن‌ها به Figma',
    '',
    '- **مسیر A (توصیه‌شده):** افزونهٔ Tokens Studio → `packages/design-tokens/dist/tokens-studio.json`؛ ست‌ها: `global`، `dark`، `editorial`؛ تم‌ها: `Dark Luxury` و `Editorial`.',
    '- **مسیر B:** Figma Desktop → Plugins → Development → Import plugin from manifest… → `design/figma/plugin/manifest.json` → Run.',
    '- اگر Figma از چند حالت پشتیبانی نکند، پلاگین پیام «Mode limit» می‌دهد (شکست نمی‌کند)؛ آن‌وقت مسیر A.',
    '',
    '## ۳. ساختار فایل (باید ساخته شود)',
    '',
    `صفحه‌ها: ${PAGES.map((p) => `\`${p}\``).join(' · ')}`,
    '',
    '## ۴. کامپوننت‌ها (همه با هر دو تم و LTR/RTL)',
    '',
    ...COMPONENTS.map((c) => `- [ ] ${c}`),
    '',
    'هر کامپوننت باید **Default، Hover، Focus، Active، Disabled** داشته باشد؛ دکمه/کارت همچنین **Loading**، و فیلتر/ناوبری **Selected**. حالت‌ها',
    'نباید به‌جای variantهای واقعی کپی شوند؛ از Component Properties (`label`, `icon`, `loading`) استفاده کنید.',
    '',
    '## ۵. قاعده‌های سخت (از `docs/design/05-components.md`)',
    '',
    '- رنگ/فاصله/شعاع/حرکت **فقط** از توکن‌ها؛ هیچ مقدار خارج از توکن.',
    '- فوکوس: حلقهٔ ۲px `focus.ring` با آفست ۲px `focus.offset`؛ هرگز حذف نشود.',
    '- جهت: ویژگی‌های منطقی (`padding-inline`, `inset-inline-start`)؛ آیکون‌های جهت‌دار آینه، بقیه نه.',
    '- ناحیهٔ لمس ≥ ۴۴px؛ رنگ هرگز تنها نشانه نباشد (متن/آیکون هم بیاید).',
    '- کپشن تصویر **همیشه** اعتبار عکاس و مجوز را نشان می‌دهد (بخشی از قصهٔ محصول).',
    '',
    '## ۶. معیار «انجام‌شده» (داوری شما)',
    '',
    '| بررسی | کی | ☐ |',
    '|---|---|---|',
    '| همهٔ صفحه‌ها و کامپوننت‌ها ساخته و نام‌گذاری‌شده‌اند | طراح | ☐ |',
    '| هر دو تم روی یک frame با تغییر تم عوض می‌شود | طراح | ☐ |',
    '| هر دو جهت LTR/RTL بازبینی شده | طراح | ☐ |',
    '| هیچ رنگ/فاصلهٔ دستی بیرون از توکن نیست | بازبین | ☐ |',
    '| «حس معماری ایران بدون کلیشه» تأیید شد | بازبین | ☐ |',
    '| لینک فایل `.fig` اینجا ثبت شد | طراح | ☐ |',
    '',
    'شاهد بصری: `design/components/components-sheet.html` و `design/components/components-extended.html` (رندرشده با همان توکن‌ها).',
    'پس از ساخت فایل، پیوند آن را در همین سند ثبت کنید تا تحویل واقعی (نه فقط مشخصات) قابل ارجاع باشد.',
    '',
    'مرجع‌ها: `design/figma/README.md` · `docs/design/05-components.md` · `docs/design/06-figma-build-guide.md`.',
    '',
  );
  return lines.join('\n');
}

/** Reads the four inputs from a repository root; never throws (missing files become empty inputs). */
export function loadInputs(root) {
  const path = (rel) => `${root.replace(/[\\/]+$/, '')}/${rel}`;
  const readJson = (rel) => { try { return JSON.parse(readFileSync(path(rel), 'utf8')); } catch { return {}; } };
  const readText = (rel) => { try { return readFileSync(path(rel), 'utf8'); } catch { return ''; } };
  const exists = (rel) => { try { readFileSync(path(rel)); return true; } catch { return false; } };
  return {
    variables: readJson('design/figma/figma-variables.json'),
    tokensStudio: readJson('packages/design-tokens/dist/tokens-studio.json'),
    manifest: readJson('design/figma/plugin/manifest.json'),
    pluginSource: readText('design/figma/plugin/code.js'),
    pluginExists: exists('design/figma/plugin/code.js'),
  };
}
