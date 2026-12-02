import type { Meta, StoryObj } from '@storybook/react-vite';
import { Accordion, AccordionItem, Cite, PullQuote } from '../index';

const meta: Meta = { title: 'Editorial', tags: ['autodocs'], parameters: { a11y: { test: 'error' } } };
export default meta;
type S = StoryObj;

export const Citations: S = {
  render: () => (
    <p style={{ maxWidth: '40rem' }}>
      متن نمونه با ارجاع به منبع<Cite n={1} display="۱" label="منبع ۱" /> و ارجاع دوم<Cite n={2} display="۲" label="منبع ۲" />.
    </p>
  ),
};

export const Quote: S = {
  render: () => <PullQuote cite="نمونهٔ آزمایشی">این یک نقل‌قول نمونه است.</PullQuote>,
};

export const Disclosure: S = {
  render: () => (
    <Accordion>
      <AccordionItem title="بخش اول" open name="demo">متن بخش اول.</AccordionItem>
      <AccordionItem title="بخش دوم" name="demo">متن بخش دوم.</AccordionItem>
    </Accordion>
  ),
};
