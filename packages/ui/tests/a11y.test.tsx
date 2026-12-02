// @vitest-environment jsdom
import { render } from '@testing-library/react';
import axe from 'axe-core';
import { describe, expect, it } from 'vitest';
import { Badge, Breadcrumb, buttonClass, Chip, Divider, FactsBox, Note, Toc } from '../src';

/** axe in jsdom: colour-contrast needs a real renderer and is covered by tokens:contrast + Storybook/Playwright. */
async function violations(ui: React.ReactElement) {
  const { container } = render(ui);
  const r = await axe.run(container, { rules: { 'color-contrast': { enabled: false } } });
  return r.violations.map((v) => `${v.id}: ${v.help}`);
}

describe('ui primitives are axe-clean', () => {
  it('breadcrumb + facts + toc', async () => {
    expect(await violations(
      <div>
        <Breadcrumb label="مسیر" items={[{ label: 'خانه', href: '/fa/' }, { label: 'تخت جمشید' }]} />
        <FactsBox title="اطلاعات" facts={[{ label: 'استان', value: 'فارس' }]} />
        <Toc label="فهرست" items={[{ id: 'a', label: 'الف' }]} />
      </div>,
    )).toEqual([]);
  });
  it('buttons, chips, badges, note, divider', async () => {
    expect(await violations(
      <div>
        <a className={buttonClass()} href="/fa/works/">آثار</a>
        <Chip pressed>همه</Chip>
        <Badge>فرهنگی</Badge>
        <Note>یادداشت</Note>
        <Divider theme="editorial" />
      </div>,
    )).toEqual([]);
  });
});
