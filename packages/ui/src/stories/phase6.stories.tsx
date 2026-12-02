import type { Meta, StoryObj } from '@storybook/react-vite';
import { Timeline, VideoFacade } from '../index';

const meta: Meta = { title: 'Phase 6', tags: ['autodocs'], parameters: { a11y: { test: 'error' } } };
export default meta;
type S = StoryObj;

const poster = `data:image/svg+xml;utf8,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="900"><rect width="1600" height="900" fill="#3a4a6b"/></svg>')}`;

export const TimelineBasic: S = {
  render: () => (
    <Timeline
      label="سال ثبت"
      items={[
        { id: 'a', label: '۱۳۵۷', title: 'نمونهٔ آزمایشی اول', tag: 'تأییدنشده', body: 'متن نمونه' },
        { id: 'b', label: '۱۳۸۳', title: 'نمونهٔ آزمایشی دوم' },
      ]}
    />
  ),
};

export const VideoNoCaptions: S = {
  render: () => <VideoFacade src="/none.mp4" poster={poster} width={1600} height={900} title="ویدئوی نمونه" playLabel="پخش ویدئوی نمونه" captionsMissing="زیرنویس در دست تهیه" creditMissing="کردیت ثبت نشده" />,
};

export const VideoWithCredit: S = {
  render: () => <VideoFacade src="/none.mp4" poster={poster} width={1600} height={900} title="ویدئوی نمونه" playLabel="پخش ویدئوی نمونه" captionsSrc="/none.vtt" captionsMissing="" credit="نمونهٔ آزمایشی · CC0" creditMissing="کردیت ثبت نشده" />,
};
