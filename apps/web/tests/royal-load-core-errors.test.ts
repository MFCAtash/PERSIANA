import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * The loud failures of the royal loader. The happy path is covered against the real
 * archive; here a throwaway content tree drives each guard so a malformed record can
 * never ship silently.
 */
const root = fs.mkdtempSync(path.join(os.tmpdir(), 'persiana-royal-core-'));
const contentDir = path.join(root, 'content');

afterAll(() => fs.rmSync(root, { recursive: true, force: true }));

const write = (rel: string, value: unknown): void => {
  const file = path.join(contentDir, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, typeof value === 'string' ? value : JSON.stringify(value));
};

const king = (slug: string, over: Record<string, unknown> = {}): Record<string, unknown> => ({
  slug,
  order: 1,
  name_fa: 'نام',
  name_en: 'Name',
  dynasty_fa: 'دودمان',
  reign_fa: '۵۵۹ تا ۵۳۰',
  empire: 'achaemenid',
  ...over,
});
const empire = (slug: string, over: Record<string, unknown> = {}): Record<string, unknown> => ({
  slug,
  order: 1,
  name_fa: 'نام',
  name_en: 'Name',
  type_fa: 'شاهنشاهی',
  span_fa: '۵۵۹ تا ۳۳۰',
  founder_fa: 'بنیان‌گذار',
  ...over,
});

async function load(): Promise<{ kings: { slug: string }[]; empires: { slug: string; kings: string[] }[] }> {
  vi.resetModules();
  const m = await import('../src/lib/royal/load-core');
  return m.loadRoyalArchive() as never;
}

beforeEach(() => {
  fs.rmSync(contentDir, { recursive: true, force: true });
  vi.stubEnv('PERSIANA_CONTENT_DIR', contentDir);
});
afterEach(() => vi.unstubAllEnvs());

describe('royal loader guards', () => {
  it('loads a minimal archive and files the kings under their empire', async () => {
    write('kings/cyrus/meta.yaml', king('cyrus'));
    write('empires/achaemenid/meta.yaml', empire('achaemenid'));
    const { kings, empires } = await load();
    expect(kings.map((k) => k.slug)).toEqual(['cyrus']);
    expect(empires.map((e) => e.slug)).toEqual(['achaemenid']);
    expect(empires[0]!.kings).toEqual(['cyrus']);
  });

  it('ignores underscore and dot folders', async () => {
    write('kings/_wip/meta.yaml', king('wip'));
    write('kings/.backup/meta.yaml', king('backup'));
    write('kings/cyrus/meta.yaml', king('cyrus'));
    write('empires/achaemenid/meta.yaml', empire('achaemenid'));
    const { kings } = await load();
    expect(kings.map((k) => k.slug)).toEqual(['cyrus']);
  });

  it('throws when a required meta key is empty', async () => {
    write('kings/cyrus/meta.yaml', king('cyrus', { name_en: '' }));
    write('empires/achaemenid/meta.yaml', empire('achaemenid'));
    await expect(load()).rejects.toThrow(/"name_en" is required/);
  });

  it('throws when a meta slug does not match its folder', async () => {
    write('kings/cyrus/meta.yaml', king('other'));
    write('empires/achaemenid/meta.yaml', empire('achaemenid'));
    await expect(load()).rejects.toThrow(/does not match the folder/);
  });

  it('throws when meta.yaml is missing', async () => {
    fs.mkdirSync(path.join(contentDir, 'kings', 'cyrus'), { recursive: true });
    write('empires/achaemenid/meta.yaml', empire('achaemenid'));
    await expect(load()).rejects.toThrow(/missing .*cyrus\/meta\.yaml/);
  });

  it('throws when a king points at an unknown empire', async () => {
    write('kings/cyrus/meta.yaml', king('cyrus', { empire: 'nope' }));
    await expect(load()).rejects.toThrow(/unknown empire "nope"/);
  });
});
