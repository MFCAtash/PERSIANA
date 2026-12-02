import type { Meta, StoryObj } from '@storybook/react-vite';
import { FriezeStrip, OrnamentalDivider, PersianPattern, RosetteLoader, SectionNumber } from '../index';

const meta: Meta = { title: 'Signature elements', tags: ['autodocs'], parameters: { a11y: { test: 'error' } } };
export default meta;
type S = StoryObj;

export const Pattern: S = {
  render: () => (
    <div style={{ display: 'grid', gap: 16, gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))' }}>
      {([['star', 8], ['star', 12], ['rosette', 8], ['rosette', 12]] as const).map(([v, n]) => (
        <div key={`${v}${n}`} style={{ position: 'relative', height: 200, border: '1px solid var(--color-border-subtle)' }}>
          <PersianPattern variant={v} points={n} opacity={0.6} />
        </div>
      ))}
    </div>
  ),
};
export const PatternControls: StoryObj<{ points: number; step: number; scale: number; strokeWidth: number; opacity: number; rotate: number }> = {
  args: { points: 8, step: 2, scale: 96, strokeWidth: 1, opacity: 0.6, rotate: 0 },
  argTypes: { points: { control: { type: 'range', min: 6, max: 16, step: 1 } }, step: { control: { type: 'range', min: 2, max: 5, step: 1 } }, scale: { control: { type: 'range', min: 48, max: 200, step: 4 } }, strokeWidth: { control: { type: 'range', min: 0.5, max: 3, step: 0.5 } }, opacity: { control: { type: 'range', min: 0.05, max: 1, step: 0.05 } }, rotate: { control: { type: 'range', min: 0, max: 90, step: 5 } } },
  render: (a) => <div style={{ position: 'relative', height: 280, border: '1px solid var(--color-border-subtle)' }}><PersianPattern {...a} /></div>,
};
export const Dividers: S = { render: () => <div style={{ display: 'grid', gap: 24 }}><OrnamentalDivider variant="stepped" /><OrnamentalDivider variant="rosette" /><OrnamentalDivider variant="line" /></div> };
export const Friezes: S = { render: () => <div style={{ display: 'grid', gap: 24 }}><FriezeStrip variant="stepped" /><FriezeStrip variant="rosette-chain" /><FriezeStrip variant="pearl" /></div> };
export const Loader: S = { render: () => <div style={{ display: 'flex', gap: 24 }}><RosetteLoader label="در حال بارگذاری" /><RosetteLoader label="در حال بارگذاری" size={56} /></div> };
export const SectionNumbers: S = { render: () => <div style={{ display: 'flex', gap: 24 }}><SectionNumber n={1} locale="fa" /><SectionNumber n={14} locale="fa" /><SectionNumber n={3} locale="en" /></div> };
