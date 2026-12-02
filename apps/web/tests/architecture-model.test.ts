import { describe, expect, it } from 'vitest';
import { ElementFrontmatterSchema, isElementPublishable } from '@/lib/architecture-model';

const fm = (o: Record<string, unknown> = {}) => ElementFrontmatterSchema.parse({ key: 'iwan', locale: 'fa', status: 'published', verified: true, sources: [{ title: 's', tier: 1 }], ...o });

describe('architecture element description policy', () => {
  it('is shown only when published + verified + sourced', () => {
    expect(isElementPublishable(fm())).toBe(true);
    expect(isElementPublishable(fm({ status: 'reviewed' }))).toBe(false);
    expect(isElementPublishable(fm({ verified: false }))).toBe(false);
    expect(isElementPublishable(fm({ sources: [] }))).toBe(false);
  });
  it('rejects a bad key or locale', () => {
    expect(ElementFrontmatterSchema.safeParse({ key: 'Bad Key', locale: 'fa', status: 'draft', verified: false }).success).toBe(false);
    expect(ElementFrontmatterSchema.safeParse({ key: 'iwan', locale: 'de', status: 'draft', verified: false }).success).toBe(false);
  });
});
