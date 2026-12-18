import { describe, expect, it } from 'vitest';
import { narrationFor, narrationPresentation, type NarrationTrack } from '../src/lib/narration';
import { work } from './factories';

describe('narration track selection', () => {
  it('returns the first approved audio track', () => {
    const w = work({ slug: 'persepolis', audio: [{ file_name: 'narration.mp3', status: 'approved', license_verified: true, author: 'ا. ب.', license: 'CC BY' }] });
    expect(narrationFor(w)?.file_name).toBe('narration.mp3');
  });

  it('is null when the work has no audio array', () => {
    expect(narrationFor(work({ slug: 'persepolis' }))).toBeNull();
  });

  it('rejects non-audio filenames', () => {
    const w = work({ slug: 'p', audio: [{ file_name: 'track.txt', status: 'approved' }] });
    expect(narrationFor(w)).toBeNull();
  });

  it('skips non-object audio entries before selecting a track', () => {
    const w = work({ slug: 'p', audio: [null, 'bad', { file_name: 'ok.mp3', status: 'approved' }] });
    expect(narrationFor(w)?.file_name).toBe('ok.mp3');
  });

  it('skips rejected and needs-review tracks', () => {
    const w = work({ slug: 'p', audio: [{ file_name: 'a.mp3', status: 'rejected' }, { file_name: 'b.m4a', status: 'needs-review' }, { file_name: 'c.ogg', status: 'approved' }] });
    expect(narrationFor(w)?.file_name).toBe('c.ogg');
  });
});

describe('narration presentation', () => {
  const base: NarrationTrack = { file_name: 'narration.mp3', title_fa: 'روایت تخت جمشید', title_en: 'Persepolis narration', author: 'ا. ب.', license: 'CC BY', license_verified: true };

  it('builds the self-hosted src and localized labels', () => {
    const fa = narrationPresentation(base, 'persepolis', 'تخت جمشید', 'fa');
    expect(fa.src).toBe('/media/persepolis/narration.mp3');
    expect(fa.title).toBe('روایت تخت جمشید');
    expect(fa.playLabel).toBe('پخش روایت صوتی');
    expect(fa.pauseLabel).toBe('توقف روایت صوتی');
  });

  it('falls back to a work-name title and shows pending credit when unverified', () => {
    const en = narrationPresentation({ file_name: 'a.mp3' }, 'persepolis', 'Persepolis', 'en');
    expect(en.title).toBe('Persepolis — Audio narration');
    expect(en.credit).toBe('Source and licence: pending');
  });
});
