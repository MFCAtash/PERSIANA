// Pure helpers for scripts/backup-drill.mjs (no dependencies, no side effects at import).
//
// A drill is not a unit test of the retention function (that already exists in test-backup): it runs the
// REAL backup and restore CLIs against a throwaway content tree, proves that a damaged snapshot is refused,
// proves a restored tree is byte-identical, and proves that the prune step removes exactly what
// selectRetention() predicts. These helpers only decide and compare; the CLI does the I/O.
import { join } from 'node:path';
import { selectRetention, sha256File, walk } from './backup.mjs';

/** Compares two directories by relative path and SHA-256. */
export function compareTrees(expectedDir, actualDir) {
  const index = (dir) => new Map(walk(dir).map((f) => [f.rel, f.abs]));
  const a = index(expectedDir);
  const b = index(actualDir);
  const missing = [...a.keys()].filter((p) => !b.has(p)).sort();
  const extra = [...b.keys()].filter((p) => !a.has(p)).sort();
  const changed = [...a.keys()].filter((p) => b.has(p) && sha256File(a.get(p)) !== sha256File(b.get(p))).sort();
  return {
    ok: missing.length === 0 && extra.length === 0 && changed.length === 0,
    files: a.size,
    missing,
    extra,
    changed,
  };
}

/**
 * Builds deterministic synthetic snapshot directories (name + createdAt) used to prove the prune step.
 * `spec` is a list of ISO days; the newest snapshot of each day is what retention keeps.
 */
export function syntheticSlots(days) {
  return days.map((day, index) => ({ name: `${day.replace(/-/g, '')}T0${String(index % 9)}0000Z`, createdAt: `${day}T0${String(index % 9)}:00:00.000Z` }));
}

/** What the prune step must keep, according to the same pure function the backup CLI uses. */
export function retentionExpectation(entries, options) {
  return selectRetention(entries, options);
}

/** Markdown evidence report for docs/phase-9/BACKUP-DRILL.md. */
export function drillMarkdown(result) {
  // Keep the committed report free of the machine's user path: show only the temp folder name.
  const pretty = (path) => {
    const match = String(path ?? '').match(/(?:^|[\\/])(?:Temp|tmp)[\\/](.+)$/i);
    return match ? `<temp>/${match[1]}` : String(path ?? '');
  };
  const icon = { pass: '✅', fail: '⛔', skip: '⏭️' };
  const bad = result.steps.filter((s) => s.status === 'fail').length;
  const lines = [
    '# دریل پشتیبان‌گیری و بازیابی (تولید خودکار)',
    '',
    `اجرا: \`npm run backup:drill\` · تاریخ: ${result.ranAt} · محیط موقت: \`${pretty(result.workspace)}\``,
    '',
    `**${bad === 0 ? 'PASS' : 'FAIL'}** — ${result.steps.filter((s) => s.status === 'pass').length} گام موفق · ${bad} ناموفق · ${result.steps.filter((s) => s.status === 'skip').length} رد‌شده`,
    '',
    '| # | گام | وضعیت | جزئیات |',
    '|---|---|---|---|',
  ];
  result.steps.forEach((s, i) => lines.push(`| ${i + 1} | ${s.name} | ${icon[s.status] ?? s.status} | ${s.detail} |`));
  lines.push(
    '',
    '## معنا',
    '',
    '- این دریل روی یک درخت محتوای **موقت** اجرا می‌شود، نه روی `content/` واقعی؛ هیچ فایل مخزن تغییر نمی‌کند.',
    '- «اسنپ‌شات خراب رد شد» یعنی بازیابی **fail-closed** است: اگر باز-هش با مانیفست نخواند، هیچ چیزی نوشته نمی‌شود.',
    '- «بازیابی بایت‌به‌بایت» یعنی `restore` همان SHA-256 را برمی‌گرداند که `backup` دید.',
    '- بخش دیتابیس فقط با `--db-url` و `--restore-db` اجرا می‌شود (چون مخرب است)؛ وگرنه SKIP گزارش می‌شود.',
    '',
    '> این فایل شاهد اجرای واقعی است، نه طرح. جزئیات عملیات: `docs/phase-9/BACKUP-RESTORE.fa.md`.',
    '',
  );
  return lines.join('\n');
}

/** CLI options for the drill. */
export function parseDrillArgs(argv, env = {}) {
  const has = (name) => argv.includes(`--${name}`);
  const value = (name) => {
    const hit = argv.find((a) => a.startsWith(`--${name}=`));
    if (hit) return hit.slice(name.length + 3);
    const i = argv.indexOf(`--${name}`);
    return i >= 0 ? argv[i + 1] : null;
  };
  return {
    json: has('json'),
    md: !has('no-md'),
    soft: has('soft'),
    dbUrl: value('db-url') ?? env.PERSIANA_DATABASE_URL ?? '',
    restoreDb: has('restore-db'),
    out: value('out') ?? env.PERSIANA_DRILL_OUT ?? 'docs/phase-9/BACKUP-DRILL.md',
    keepDaily: Number(value('keep-daily') ?? 7),
    keepWeekly: Number(value('keep-weekly') ?? 4),
    workspace: value('workspace') ?? null,
    now: env.PERSIANA_DRILL_NOW ? new Date(env.PERSIANA_DRILL_NOW) : new Date(),
  };
}

/** A tiny, clearly-labelled content fixture (never the real content). */
export function fixtureFiles() {
  return {
    'heritage/demo/meta.yaml': 'slug: demo\nname_fa: نمونهٔ دریل\n',
    'heritage/demo/facts.md': '| # | claim | section | source | confidence |\n|---|---|---|---|---|\n| 1 | demo | 1 | TODO | unverified |\n',
    'heritage/demo/fa.mdx': '---\nslug: demo\n---\nبدنهٔ نمونه\n',
    'heritage/demo/images/photo.bin': Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x00, 0x01, 0x02, 0x03, 0xff]),
  };
}

export const fixturePath = (workspace) => join(workspace, 'fixture-content');