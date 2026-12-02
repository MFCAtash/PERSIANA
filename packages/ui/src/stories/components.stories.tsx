'use client';
import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button, Card, Badge, Dialog, Input, Lightbox, Pagination, Select, Skeleton, CardSkeleton, SkeletonGroup, Tabs, Textarea, Tooltip, type LightboxItem } from '../index';

const meta: Meta = { title: 'Components', tags: ['autodocs'], parameters: { a11y: { test: 'error' } } };
export default meta;
type S = StoryObj;

const photo = (c: string) => `data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600"><rect width="800" height="600" fill="${c}"/></svg>`)}`;
const ITEMS: LightboxItem[] = [
  { src: photo('#6b5a3a'), alt: 'ط¯ط±ظˆط§ط²ظ‡ظ” ظ…ظ„ظ„طŒ ظ†ظ…ظˆظ†ظ‡', caption: 'ط¯ط±ظˆط§ط²ظ‡ظ” ظ…ظ„ظ„', credit: 'ظ†ظ…ظˆظ†ظ‡ظ” ط¢ط²ظ…ط§غŒط´غŒ', license: 'CC BY-SA 4.0', sourceUrl: 'https://example.org' },
  { src: photo('#3a4a6b'), alt: 'ظ¾ظ„ع©ط§ظ† ط¢ظ¾ط§ط¯ط§ظ†ط§طŒ ظ†ظ…ظˆظ†ظ‡', caption: 'ظ¾ظ„ع©ط§ظ† ط¢ظ¾ط§ط¯ط§ظ†ط§', credit: 'ظ†ظ…ظˆظ†ظ‡ظ” ط¢ط²ظ…ط§غŒط´غŒ', license: 'CC0' },
  { src: photo('#4a6b5a'), alt: 'طھطµظˆغŒط± ط¨ط¯ظˆظ† ع©ط±ط¯غŒطھ (ط­ط§ظ„طھ ظ‡ط´ط¯ط§ط±)' },
];
const L = { close: 'ط¨ط³طھظ†', next: 'ط¨ط¹ط¯غŒ', prev: 'ظ‚ط¨ظ„غŒ', dialog: 'ظ†ظ…ط§غŒط´ع¯ط± طھطµظˆغŒط±', creditMissing: 'ع©ط±ط¯غŒطھ ط§غŒظ† طھطµظˆغŒط± ظ‡ظ†ظˆط² ط«ط¨طھ ظ†ط´ط¯ظ‡', creditPrefix: 'ط¹ع©ط§ط³', licensePrefix: 'ظ…ط¬ظˆط²', source: 'ظ…ظ†ط¨ط¹' };

export const Buttons: S = {
  render: () => (
    <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
      <Button>ع©ط§ظˆط´ ط¢ط«ط§ط±</Button>
      <Button variant="secondary">ظ†ظ‚ط´ظ‡</Button>
      <Button variant="ghost">ط¨غŒط´طھط±</Button>
      <Button loading loadingLabel="ط¯ط± ط­ط§ظ„ ط¨ط§ط±ع¯ط°ط§ط±غŒ">ط§ط±ط³ط§ظ„</Button>
      <Button disabled>ط؛غŒط±ظپط¹ط§ظ„</Button>
      <Button size="sm">ع©ظˆع†ع©</Button>
      <Button size="lg">ط¨ط²ط±ع¯</Button>
    </div>
  ),
};

export const Cards: S = {
  render: () => (
    <div style={{ display: 'grid', gap: 16, gridTemplateColumns: 'repeat(auto-fill,minmax(240px,1fr))' }}>
      <Card href="#a" title="طھط®طھ ط¬ظ…ط´غŒط¯" meta="ظپط§ط±ط³ آ· ظ‡ط®ط§ظ…ظ†ط´غŒ" badge={<Badge>ظپط±ظ‡ظ†ع¯غŒ</Badge>} media={<img src={photo('#6b5a3a')} alt="" />} footer={<span>غ±غ¹غ·غ¹</span>} />
      <Card title="ظ¾ط§ط³ط§ط±ع¯ط§ط¯ (ط¨ط¯ظˆظ† ظ¾غŒظˆظ†ط¯)" meta="ظپط§ط±ط³ آ· ظ‡ط®ط§ظ…ظ†ط´غŒ" media={<img src={photo('#3a4a6b')} alt="" />} />
      <CardSkeleton label="ط¯ط± ط­ط§ظ„ ط¨ط§ط±ع¯ط°ط§ط±غŒ" />
    </div>
  ),
};

export const Fields: S = {
  render: () => (
    <form style={{ display: 'grid', gap: 16, maxWidth: 420 }} onSubmit={(e) => e.preventDefault()}>
      <Input label="ظ†ط§ظ…" hint="ظ†ط§ظ… ظˆ ظ†ط§ظ… ط®ط§ظ†ظˆط§ط¯ع¯غŒ" required />
      <Input label="ط§غŒظ…غŒظ„" type="email" placeholder="name@example.com" hint="ظ‡ظ…غŒط´ظ‡ ع†ظ¾â€Œط¨ظ‡â€Œط±ط§ط³طھ" />
      <Input label="ط´ظ…ط§ط±ظ‡ظ” ظ†ط§ط¯ط±ط³طھ" error="ظ…ظ‚ط¯ط§ط± ظˆط§ط±ط¯ط´ط¯ظ‡ ظ…ط¹طھط¨ط± ظ†غŒط³طھ" defaultValue="طںطں" />
      <Select label="ط¯ظˆط±ظ‡" placeholder="ط§ظ†طھط®ط§ط¨ ع©ظ†غŒط¯" options={[{ value: 'ach', label: 'ظ‡ط®ط§ظ…ظ†ط´غŒ' }, { value: 'sas', label: 'ط³ط§ط³ط§ظ†غŒ' }, { value: 'saf', label: 'طµظپظˆغŒ' }]} />
      <Textarea label="ظ¾غŒط§ظ…" hint="ط­ط¯ط§ع©ط«ط± غµغ°غ° ظ†ظˆغŒط³ظ‡" />
      <Input label="ط؛غŒط±ظپط¹ط§ظ„" disabled defaultValue="ط«ط§ط¨طھ" />
    </form>
  ),
};

export const TabsDemo: S = {
  name: 'Tabs',
  render: () => (
    <Tabs label="ط¨ط®ط´â€Œظ‡ط§غŒ ط§ط«ط±" items={[
      { id: 'o', label: 'ظ†ع¯ط§ظ‡ ع©ظ„غŒ', panel: <p>ط®ظ„ط§طµظ‡â€Œط§غŒ ط§ط² ط§ط«ط±.</p> },
      { id: 'h', label: 'طھط§ط±غŒط®ع†ظ‡', panel: <p>ط²ظ…ط§ظ†â€Œط¨ظ†ط¯غŒ ط³ط§ط®طھ.</p> },
      { id: 'a', label: 'ظ…ط¹ظ…ط§ط±غŒ', panel: <p>ط¹ظ†ط§طµط± ظ…ط¹ظ…ط§ط±غŒ.</p> },
      { id: 'x', label: 'ط؛غŒط±ظپط¹ط§ظ„', panel: null, disabled: true },
    ]} />
  ),
};

export const DialogDemo: S = {
  name: 'Dialog',
  render: () => {
    const [open, setOpen] = useState(false);
    return (
      <>
        <Button onClick={() => setOpen(true)}>ط¨ط§ط² ع©ط±ط¯ظ† ع¯ظپطھâ€Œظˆع¯ظˆ</Button>
        <Dialog open={open} onClose={() => setOpen(false)} title="ط§ط´طھط±ط§ع©â€Œع¯ط°ط§ط±غŒ" description="ظ¾غŒظˆظ†ط¯ ط§غŒظ† ط§ط«ط± ط±ط§ ع©ظ¾غŒ ع©ظ†غŒط¯." closeLabel="ط¨ط³طھظ†"
          footer={<><Button variant="ghost" onClick={() => setOpen(false)}>ط§ظ†طµط±ط§ظپ</Button><Button onClick={() => setOpen(false)}>ع©ظ¾غŒ ظ¾غŒظˆظ†ط¯</Button></>}>
          <Input label="ظ¾غŒظˆظ†ط¯" type="url" defaultValue="https://example.org/works/persepolis" readOnly />
        </Dialog>
      </>
    );
  },
};

export const LightboxDemo: S = {
  name: 'Lightbox',
  render: () => {
    const [open, setOpen] = useState(false);
    const [i, setI] = useState(0);
    return (
      <>
        <Button onClick={() => setOpen(true)}>ظ†ظ…ط§غŒط´ طھطµط§ظˆغŒط±</Button>
        <Lightbox open={open} items={ITEMS} index={i} onIndexChange={setI} onClose={() => setOpen(false)} labels={L} />
      </>
    );
  },
};

export const Tooltips: S = {
  render: () => (
    <div style={{ display: 'flex', gap: 24, paddingBlock: 48 }}>
      <Tooltip content="ظ†ظ‚ط´ظ‡ظ” ط§غŒط±ط§ظ†"><Button variant="secondary">ظ†ظ‚ط´ظ‡</Button></Tooltip>
      <Tooltip content="ع©ظ¾غŒ ظ¾غŒظˆظ†ط¯" placement="bottom"><Button variant="ghost">ظ¾غŒظˆظ†ط¯</Button></Tooltip>
    </div>
  ),
};

export const Pages: S = {
  render: () => {
    const [p, setP] = useState(5);
    return <Pagination page={p} pageCount={20} onPageChange={setP} label="طµظپط­ظ‡â€Œط¨ظ†ط¯غŒ" prevLabel="طµظپط­ظ‡ظ” ظ‚ط¨ظ„" nextLabel="طµظپط­ظ‡ظ” ط¨ط¹ط¯" pageLabel={(n) => `طµظپط­ظ‡ظ” ${n}`} />;
  },
};

export const Skeletons: S = {
  render: () => (
    <SkeletonGroup label="ط¯ط± ط­ط§ظ„ ط¨ط§ط±ع¯ط°ط§ط±غŒ" className="ui-skel-group">
      <Skeleton variant="circle" /><Skeleton width="60%" /><Skeleton /><Skeleton variant="block" />
    </SkeletonGroup>
  ),
};

