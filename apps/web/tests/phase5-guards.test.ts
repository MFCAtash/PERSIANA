import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import en from '../messages/en.json';
import fa from '../messages/fa.json';
import routes from '../src/lib/routes.json';

const SRC = path.resolve(__dirname, '../src');
const walk = (d: string): string[] => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
const placeholders = (s: string): string[] => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1] as string).sort();
const flat = (o: unknown, p = ''): [string, string][] =>
  Object.entries(o as Record<string, unknown>).flatMap(([k, v]) => (typeof v === 'string' ? [[`${p}${k}`, v] as [string, string]] : v && typeof v === 'object' ? flat(v, `${p}${k}.`) : []));

describe('phase 5 guards', () => {
  it('every ICU placeholder exists in both languages', () => {
    const en_ = new Map(flat(en));
    for (const [k, v] of flat(fa)) expect(placeholders(en_.get(k) ?? '')).toEqual(placeholders(v));
  });

  it('every static route has a page in the right route group (theme)', () => {
    for (const r of routes) {
      const group = r.theme === 'dark' ? '(dark)' : '(editorial)';
      const dir = path.join(SRC, 'app/[locale]', group, ...r.path.split('/').filter(Boolean));
      expect(fs.existsSync(path.join(dir, 'page.tsx'))).toBe(true);
    }
  });

  it('client components only use namespaces that LocaleShell sends to the browser', () => {
    const shell = fs.readFileSync(path.join(SRC, 'components/LocaleShell.tsx'), 'utf8');
    const sent = new Set([...(/CLIENT_NAMESPACES = \[([^\]]+)\]/.exec(shell)?.[1] ?? '').matchAll(/'(\w+)'/g)].map((m) => m[1]));
    const used = new Set<string>();
    for (const f of walk(SRC).filter((x) => /\.tsx$/.test(x))) {
      const t = fs.readFileSync(f, 'utf8');
      if (!/^'use client'/.test(t)) continue;
      for (const m of t.matchAll(/useTranslations\('(\w+)'\)/g)) used.add(m[1] as string);
    }
    expect([...used].filter((ns) => !sent.has(ns))).toEqual([]);
    for (const ns of sent) expect(Object.keys(fa)).toContain(ns);
  });

  it('every namespace used on the server exists in both message files', () => {
    const ns = new Set<string>();
    for (const f of walk(SRC).filter((x) => /\.tsx?$/.test(x))) {
      const t = fs.readFileSync(f, 'utf8');
      for (const m of t.matchAll(/namespace: '(\w+)'|ns="(\w+)"|useTranslations\('(\w+)'\)/g)) ns.add((m[1] ?? m[2] ?? m[3]) as string);
    }
    for (const n of ns) { expect(Object.keys(fa)).toContain(n); expect(Object.keys(en)).toContain(n); }
  });

  it('the favourites page is never indexable', () => {
    expect(routes.find((r) => r.path === '/favorites/')?.indexable).toBe(false);
  });
});
