import type { Meta, StoryObj } from '@storybook/react-vite';
import { Badge, Breadcrumb, buttonClass, Chip, Divider, FactsBox, Frieze, Note, Overline, Toc } from '../components/primitives';

const meta: Meta = { title: 'Primitives', tags: ['autodocs'] };
export default meta;
type S = StoryObj;

export const Buttons: S = {
  render: () => (
    <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
      <a className={buttonClass({ variant: 'primary' })} href="#">کاوش آثار</a>
      <a className={buttonClass({ variant: 'secondary' })} href="#">نقشه</a>
      <a className={buttonClass({ variant: 'ghost' })} href="#">بیشتر</a>
      <a className={buttonClass({ variant: 'primary', size: 'lg' })} href="#">بزرگ</a>
      <a className={buttonClass({ variant: 'primary', size: 'sm' })} href="#">کوچک</a>
    </div>
  ),
};
export const Badges: S = { render: () => <div style={{ display: 'flex', gap: 8 }}><Badge>فرهنگی</Badge><Badge tone="warning">تأییدنشده</Badge></div> };
export const Chips: S = { render: () => <div style={{ display: 'flex', gap: 8 }}><Chip pressed>همه</Chip><Chip>فرهنگی</Chip><Chip>طبیعی</Chip></div> };
export const OverlineText: S = { render: () => <Overline>میراث جهانی ایران</Overline> };
export const Crumbs: S = { render: () => <Breadcrumb label="مسیر صفحه" items={[{ label: 'خانه', href: '#' }, { label: 'آثار', href: '#' }, { label: 'تخت جمشید' }]} /> };
export const Facts: S = { render: () => <div style={{ maxWidth: 320 }}><FactsBox title="اطلاعات کلیدی" facts={[{ label: 'استان', value: 'فارس' }, { label: 'دوره', value: 'هخامنشی' }, { label: 'اطمینان', value: <Badge tone="warning">تأییدنشده</Badge> }]} /></div> };
export const Contents: S = { render: () => <div style={{ maxWidth: 240 }}><Toc label="فهرست مطالب" items={[{ id: 'a', label: 'نگاه کلی' }, { id: 'b', label: 'تاریخچه' }]} /></div>, parameters: { viewport: { defaultViewport: 'desktop' } } };
export const Notice: S = { render: () => <Note>متن پیش‌نویس است و هنوز راستی‌آزمایی نشده.</Note> };
export const Ornaments: S = {
  render: () => (
    <div>
      <Divider theme="dark" />
      <Divider theme="dark" name="dividers/divider-stepped.svg" />
      <Frieze theme="dark" />
    </div>
  ),
  parameters: { a11y: { test: 'error' } },
};
