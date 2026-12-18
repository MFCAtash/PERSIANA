import { describe, expect, it } from 'vitest';
import { MediaSchema, TimelineEventSchema, WorkMetaSchema } from '@/lib/content/schema';
import { workTimeline } from '@/lib/timeline';
import { usableVideos, videoCredit, videoSources, videoTitle } from '@/lib/video';

const ev = (o: Record<string, unknown>) => TimelineEventSchema.parse({ id: 'e1', label_fa: '۵۱۸ پ.م', title_fa: 'آغاز ساخت', ...o });

describe('per-work timeline', () => {
  it('shows only verified events that name a source', () => {
    const meta = { timeline: [ev({ id: 'a', source: 'منبع', verified: true }), ev({ id: 'b', source: 'منبع' }), ev({ id: 'c', verified: true })] };
    expect(workTimeline(meta, 'fa').map((r) => r.id)).toEqual(['a']);
  });
  it('needs a title and label in the requested language (no fallback)', () => {
    const meta = { timeline: [ev({ source: 's', verified: true })] };
    expect(workTimeline(meta, 'en')).toEqual([]);
    const full = { timeline: [ev({ source: 's', verified: true, title_en: 'Construction begins', label_en: 'c. 518 BCE', text_en: 'x' })] };
    expect(workTimeline(full, 'en')).toEqual([{ id: 'e1', label: 'c. 518 BCE', title: 'Construction begins', text: 'x' }]);
  });
  it('is optional in meta.yaml and defaults to empty', () => {
    const m = WorkMetaSchema.parse({ slug: 'x', name_fa: 'ا', name_en: 'A', category: 'cultural', status: 'draft', verified: false, confidence: 'unverified' });
    expect(m.timeline).toEqual([]);
  });
});

describe('videos', () => {
  const v = MediaSchema.parse({
    work_slug: 'x',
    videos: [
      { file_name: 'a.mp4', poster_file: 'a.jpg', width: 1280, height: 720, status: 'approved', captions_fa: 'a.fa.vtt' },
      { file_name: 'b.webm', poster_file: 'b.jpg', width: 1280, height: 720, status: 'needs-review' },
    ],
  }).videos;
  it('only approved videos are used; media.yaml without videos stays valid', () => {
    expect(usableVideos(v).map((x) => x.file_name)).toEqual(['a.mp4']);
    expect(MediaSchema.parse({ work_slug: 'x' }).videos).toEqual([]);
    expect(usableVideos(undefined)).toEqual([]);
  });
  it('rejects non-mp4/webm file names', () => {
    expect(MediaSchema.safeParse({ work_slug: 'x', videos: [{ file_name: 'a.mov', poster_file: 'p', width: 1, height: 1, status: 'approved' }] }).success).toBe(false);
  });
  it('urls, captions only for the locale that has them, credit pending until verified', () => {
    const a = v[0]!;
    expect(videoSources('x', a, 'fa')).toMatchObject({ src: '/media/x/videos/a.mp4', type: 'video/mp4', poster: '/media/x/videos/a.jpg', captionsSrc: '/media/x/videos/a.fa.vtt', captionsLang: 'fa' });
    expect(videoSources('x', a, 'en')).not.toHaveProperty('captionsSrc');
    expect(videoSources('x', v[1]!, 'fa').type).toBe('video/webm');
    expect(videoCredit(a, 'en')).toBe('Source and licence: pending');
    expect(videoTitle(a, 'en', 'Fallback')).toBe('Fallback');
  });
  it('shows the verified author/licence credit and prefers explicit attribution text', () => {
    const a = v[0]!;
    const verified = { ...a, license_verified: true, author: 'A. Author', license: 'CC BY' };
    expect(videoCredit(verified, 'en')).toBe('A. Author — CC BY');
    expect(videoCredit({ ...verified, attribution_text: 'Courtesy of the Museum' }, 'fa')).toBe('Courtesy of the Museum');
  });
});
