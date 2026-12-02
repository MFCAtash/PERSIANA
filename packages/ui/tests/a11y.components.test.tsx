// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import axe from 'axe-core';
import { afterEach, describe, expect, it } from 'vitest';
import { Button, Card, CardSkeleton, Dialog, FriezeStrip, Input, Lightbox, OrnamentalDivider, Pagination, PersianPattern, RosetteLoader, Select, SectionNumber, Tabs, Textarea, Tooltip } from '../src';

afterEach(cleanup);
/** color-contrast needs a real renderer → covered by tokens:contrast and the Storybook a11y addon (test: 'error'). */
async function violations(root: Element = document.body) {
  const r = await axe.run(root, { rules: { 'color-contrast': { enabled: false } } });
  return r.violations.map((v) => `${v.id}: ${v.help}`);
}
const lb = { close: 'بستن', next: 'بعدی', prev: 'قبلی', dialog: 'نمایشگر', creditMissing: 'کردیت ثبت نشده', creditPrefix: 'عکاس', licensePrefix: 'مجوز', source: 'منبع' };

describe('Phase 4 components are axe-clean', () => {
  it('buttons, cards, fields', async () => {
    const { container } = render(
      <main>
        <Button>ارسال</Button><Button loading loadingLabel="در حال ارسال">ارسال</Button><Button disabled>غیرفعال</Button>
        <Card href="/x" title="تخت جمشید" meta="فارس" headingLevel={2} />
        <CardSkeleton label="در حال بارگذاری" />
        <form>
          <Input label="نام" hint="راهنما" required /><Input label="ایمیل" type="email" error="نامعتبر" />
          <Select label="دوره" placeholder="انتخاب" options={[{ value: 'a', label: 'هخامنشی' }]} /><Textarea label="پیام" />
        </form>
      </main>,
    );
    expect(await violations(container)).toEqual([]);
  });
  it('tabs, pagination, tooltip', async () => {
    const { container } = render(
      <main>
        <Tabs label="بخش‌ها" items={[{ id: 'a', label: 'الف', panel: <p>الف</p> }, { id: 'b', label: 'ب', panel: <p>ب</p> }]} />
        <Pagination page={3} pageCount={9} label="صفحه‌بندی" prevLabel="قبلی" nextLabel="بعدی" pageLabel={(n) => `صفحهٔ ${n}`} hrefFor={(n) => `?p=${n}`} />
        <Tooltip content="راهنما"><button>دکمه</button></Tooltip>
      </main>,
    );
    expect(await violations(container)).toEqual([]);
  });
  it('dialog and lightbox (portals → check body)', async () => {
    render(<><Dialog open onClose={() => {}} title="عنوان" description="توضیح" closeLabel="بستن"><p>متن</p></Dialog></>);
    expect(await violations()).toEqual([]);
    cleanup();
    render(<Lightbox open items={[{ src: '/a.jpg', alt: 'الف', credit: 'x' }, { src: '/b.jpg', alt: 'ب' }]} index={0} onIndexChange={() => {}} onClose={() => {}} labels={lb} />);
    expect(await violations()).toEqual([]);
  });
  it('signature elements', async () => {
    const { container } = render(<main><PersianPattern /><OrnamentalDivider /><FriezeStrip /><RosetteLoader label="در حال بارگذاری" /><h2><SectionNumber n={1} /> نگاه کلی</h2></main>);
    expect(await violations(container)).toEqual([]);
  });
});
