import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';

/**
 * The content root is resolved once at import time, from PERSIANA_CONTENT_DIR when set
 * (CI / Docker) and otherwise from the repository layout. Both branches are pinned here
 * by re-importing the module after stubbing the environment.
 */
afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe('content paths', () => {
  it('resolves the repository content folder by default', async () => {
    vi.stubEnv('PERSIANA_CONTENT_DIR', '');
    vi.resetModules();
    const m = await import('../src/lib/content/paths');
    expect(m.CONTENT_DIR.replace(/\\/g, '/')).toMatch(/\/content$/);
    expect(m.HERITAGE_DIR.replace(/\\/g, '/')).toMatch(/\/content\/heritage$/);
    expect(m.workDir('persepolis').replace(/\\/g, '/')).toMatch(/\/content\/heritage\/persepolis$/);
  });

  it('honours PERSIANA_CONTENT_DIR when it is set', async () => {
    vi.stubEnv('PERSIANA_CONTENT_DIR', path.join('srv', 'persiana-content'));
    vi.resetModules();
    const m = await import('../src/lib/content/paths');
    expect(m.CONTENT_DIR).toBe(path.resolve(path.join('srv', 'persiana-content')));
  });
});
