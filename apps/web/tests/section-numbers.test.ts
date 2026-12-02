import { describe, expect, it } from 'vitest';
import { rehypeSectionNumbers, sectionNumberNode } from '@/lib/content/rehype-section-numbers';

interface TestNode {
  type?: string;
  tagName?: string;
  value?: string;
  properties?: { id?: string; className?: string[]; ariaHidden?: string; [key: string]: unknown };
  children?: TestNode[];
}

const h2 = (id: string, text: string) => ({ type: 'element', tagName: 'h2', properties: { id }, children: [{ type: 'text', value: text }] });
const tree = () => ({
  children: [
    { type: 'element', tagName: 'h1', properties: {}, children: [{ type: 'text', value: 'title' }] },
    h2('a', 'الف'),
    { type: 'element', tagName: 'p', properties: {}, children: [{ type: 'text', value: 'x' }] },
    { type: 'element', tagName: 'section', properties: {}, children: [h2('b', 'ب')] },
    h2('c', 'ج'),
  ],
});

describe('rehypeSectionNumbers', () => {
  it('numbers h2 only, keeps ids, nests, localises digits', () => {
    const t = tree();
    rehypeSectionNumbers({ locale: 'fa' })(t as never);
    const all: TestNode[] = [];
    const collect = (n: TestNode) => { if (n.tagName === 'h2') all.push(n); (n.children ?? []).forEach(collect); };
    (t.children as TestNode[]).forEach(collect);
    expect(all.map((h) => h.properties?.id)).toEqual(['a', 'b', 'c']);
    expect(all.map((h) => h.children?.[0]?.children?.[0]?.value)).toEqual(['۰۱', '۰۲', '۰۳']);
    expect(all[0]?.children?.[1]?.value).toBe('الف'); // heading text untouched
    expect(t.children[0]).toMatchObject({ tagName: 'h1', children: [{ type: 'text' }] }); // h1 not numbered
  });
  it('only the first number counts against the signature budget; all are aria-hidden', () => {
    const t = tree();
    rehypeSectionNumbers({ locale: 'en' })(t as never);
    const nums: TestNode[] = [];
    const collect = (n: TestNode) => { if (n.properties?.className?.includes('ui-secnum')) nums.push(n); (n.children ?? []).forEach(collect); };
    (t.children as TestNode[]).forEach(collect);
    expect(nums.map((n) => 'data-sig' in (n.properties ?? {}))).toEqual([true, false, false]);
    nums.forEach((n) => expect(n.properties?.ariaHidden).toBe('true'));
    expect(nums.map((n) => n.children?.[0]?.value)).toEqual(['01', '02', '03']);
  });
  it('pads', () => {
    expect(sectionNumberNode(7, 'en', true, 3).children[0]).toEqual({ type: 'text', value: '007' });
  });
});
