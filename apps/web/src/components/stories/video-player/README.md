# Cinematic `VideoPlayer`

Advanced, modular, cinematic video player for Persiana Stories. Public API is
unchanged: `import { VideoPlayer } from './VideoPlayer'` with `{ story, locale, next?, skin?, className? }`.
Skins: `cinematic` (default) | `gold` | `noir`. Dir `ltr`, bilingual `fa`/`en` i18n via `next-intl` (`Stories.*`).

## Architecture

```
stories/VideoPlayer.tsx                 // orchestration + render; keeps the public component stable
stories/video-player/
  constants.ts                          // tunables (rates, seek steps, timings, sprite geometry, event name)
  types.ts                              // QualitySource, QualitySelection, PlayerSettingsPatch, PlayerSkin, PlayerEnv
  utils.ts                              // pure helpers (clamp/safeTime/seek, buffered, sprite, quality pick, resume, chapters)
  usePrefersReducedMotion.ts            // OS reduced-motion via useSyncExternalStore
  useScrollMiniPlayer.ts                // IntersectionObserver -> in-page mini player
```

The **Media Element is the single source of truth**. We render `<video>` and drive `v.src`/`v.load()`, restoring
`currentTime`, `playbackRate`, `volume`, `muted`, and playing state across source switches. No `setState` mirrors
`v.paused`; `play`/`pause`/`playing`/`ended` events set UI state.

## State

Consolidated `useState`, no contradictory booleans. Core: `isPlaying, currentTime, duration, buffered, volume, muted,
rate, isLoading, isBuffering(waiting), isSeeking, error(playbackError), isFullscreen, isCinema(theater), isPiP,
isControlsVisible(ui), hover, menu, ended, countdown, mini, infoHidden, seekStep, autoQuality, selectedQuality`.
`isSeekingRef`/`menuRef`/`hoverRef` mirrors are kept in effects (never read/written during render) so the auto-hide
timer makes correct decisions. Reduced-motion is read via `matchMedia`.

## Events

Handled + cleaned up: `loadedmetadata, loadeddata, durationchange, canplay, play, playing, pause, timeupdate, progress,
seeking, seeked, waiting, ended, volumechange(→ v.volume/local state), ratechange(→ rate effect), error, emptied,
ended`, `fullscreenchange`, `enterpictureinpicture`, `leavepictureinpicture`, `visibilitychange`, `pointerdown`,
`pointermove`, `pointerleave`, `pointerup/cancel`, `keydown`, `IntersectionObserver`, Network Information `change`
(re-evaluated in `pickAutoQuality`). All `addEventListener`/timer cleanups run on unmount; `hideTimer`, `resumedTimer`,
countdown, and source-switch listeners are cleared. Per-story state (`viewed`, saved/event markers, `ended`, `countdown`,
`resumed`, `error`, `isSeeking`, `pendingRestore`, source tokens) resets on `story.slug`/source change.

## Timeline direction & progress (fixed)

The timeline is a **time axis**, not a UI flow, so it always runs **left → right** — even on the Persian `dir="rtl"`
pages. Two independent mechanisms guarantee this:

1. **CSS coordinate system.** `.st-timeline` (and `.st-tl-track`) declare `direction: ltr`. The fill layers use
   `inset-inline-start: 0` + `transform-origin: left center`; the knob/chapters are positioned with logical
   `inset-inline-start` percentages. A historical global rule (`[dir='rtl'] .st-tl-played { transform-origin: right }`)
   matched the RTL `<html>` ancestor even though the player sets `dir="ltr"`, so `scaleX` grew from the **right** edge.
   That selector has been removed for the timeline; no RTL rule may mirror it.
2. **One paint path from the real media clock.** `playedRef`/`knobRef` are painted imperatively by `paintProgress(ratio)`,
   clamped to `0..1` and derived from `video.currentTime / video.duration` (guarded for `NaN`/`0`). While `playing`, a
   single `requestAnimationFrame` loop follows the media clock and updates only the two DOM nodes (no React render per
   frame); it is cancelled on pause/ended/unmount. When not playing, an effect paints the committed `current/duration`
   once (pause, seek, replay, ended, source change). React state is never used as the visual source of truth, so the
   4 Hz `timeupdate` cadence can no longer make the bar jump backwards.
3. **Three independent layers:** track (background), `st-tl-buffer` (`buffered` seconds), `st-tl-played` (playback time).
   They are stacked with `z-index` 0/1/2 (chapters 3) and never share a width or animation.
4. **Seeking:** pointer ratio is always measured from the **left** edge (`clientX - rect.left`), painted immediately on
   `pointerdown`/drag before the media round-trip, then reconciled on `seeked`. `timeupdate` values are ignored while
   `video.seeking` is true, preventing backward jumps. Drag and touch use pointer capture; keyboard Home/End/arrows stay
   correct. Source changes (`emptied`) drop stale buffered ranges and reset the timeline to the restored position.

Acceptance verified in-browser (`fa` RTL and `en` LTR, 376 px and 899 px timelines): 0% → left edge, 25/50/75% exact
fill with `startGap = 0`, 100% → right edge, knob centered on the fill edge, buffer independent, replay resets to 0.

## Race conditions

`sourceToken` ref + `loadedmetadata` guard ignores events from superseded sources. On story change we reset, clear old
timers, ignore stale `pendingRestore`, and don't re-apply resume. On quality/source switch we set `skipResumeRef`, add a
one-shot `loadedmetadata`, restore position + playing, and on `error` fall back once to the always-present main `story.src`
preserving position before surfacing `st-error` + Retry. Multiple players: module-level `activePlayers` pauses all others
on `play`; removed on `pause`/`ended`/unmount. `play().catch(...)` everywhere; `toggleFullscreen` does **not** clear a
playback error; `Retry` `load()` + `play()`.

## Features implemented

- **Cinematic design system:** `st-player` dark; `#101522`/`#080A0F`/`#C5A15D`/`#D7D9DF`; glass controls (translucent +
  blur + hairline + soft shadow); button hover/active/focus-visible/aria-label; consistent icons; quick micro-interactions;
  smooth timeline; settings transition; cinema/overlay transitions; **reduced-motion**; ambient background from `story.poster`
  (fills letterbox; harmless when `data-reduced-motion`); optional ambient toggle is left to a prop.
- **Video Container / Surface:** aspect-ratio + `object-fit`, `data-orientation`, `poster`, no layout shift, click-to-play,
  shade, loading/error overlays, controls; click on image toggles.
- **Information Overlay:** `st-player-info` (glass, top-inline-start, not covering core picture): title, short desc,
  duration, `location`, `creator`, current chapter; **hide/show** (`infoHidden`, persisted). Nothing is painted over the film
  by default; `.st-player-caption` sits **below**. 
- **Control Bar:** `st-controls` = `st-timeline` + `st-controls-row`(`st-controls-primary` / `st-spacer` /
  `st-controls-secondary`); responsive compaction.
- **Playback:** Play/Pause synced to events; **Replay**; **Seek ±step (5/10/15, persisted `seekStep`)**; timeline keyboard
  ±5/±10 + Home/End; **Volume** + Mute + slider + persisted; **Speed** `0.25,0.5,0.75,1,1.25,1.5,1.75,2` + persisted;
  **Quality** `Auto` + provided renditions only + no lost position + no non-existent qualities + `Auto` picks best fitting
  rendition (see Limitations); `story.qualities`.
- **Smart Timeline:** `role=slider`, current/total/**remaining**, progress, **buffered**, click + drag + pointer-capture +
  touch + RTL-ready math, tooltip time + **sprite thumbnail** (12×160×90 + cached single sprite + clamped index) +
  **chapter markers** + current chapter; optimized (transform scaleX, no layout shift, single update path).
- **Chapters:** `Story.chapters?: StoryChapter[] {start,end?,title}`; markers + seek via marker/keyboard; current chapter
  shown; nothing rendered when absent. (No chapter data shipped; schema is ready.)
- **Modes:** Standard; **Cinema** (independent of Fullscreen, body class, Esc, transition); **Fullscreen API** + sync +
  Esc + mobile-safe; **PiP** (`document.pictureInPictureEnabled`, `enter/leave`, `document.pictureInPictureElement`, hide
  when unsupported, aria-pressed, no state conflict); **Mini Player (in-page)** + on-scroll shrink + manual toggle + Esc;
  separate from browser PiP.
- **Smart Controls:** **Auto-hide** (`HIDE_DELAY_MS`, show on interaction/pause/hover/focus/timeline/menu/loading, no
  hide while paused/seeking/menu open, **all timers cleaned**); full keyboard set; no action while typing; no scroll
  conflict.
- **Keyboard** (RTL not affected; player `dir=ltr`): `Space`/`K`, `←`−, `→`+, `Shift+←`−, `Shift+→`+, `↑`,`↓`, `M`, `F`,
  `P`, `C`, `Esc`, `0`, `1..9`. 
- **Smart features:** **Resume Playback** (saved `progress`, `?t=`, `resumed` chip + start-over, invalid guard,
  `position>1 && <duration-4`, `!completed`, throttle + pause + `visibilitychange` + unmount, restart); **Auto Next**
  (`ended`, `AUTO_NEXT_SECONDS`, cancel, `autoNext` persisted, `next`, no forced autoplay beyond this explicit feature);
  **Playback Memory** (`seekStep`, `autoQuality`, `infoHidden`, `autoNext`, `rate`, `volume`, `muted`, progress);
  **Ambient Background**; **Smart Thumbnail Preview**; **no double audio**; **no stale previous-video data**.
- **Persistence:** Persiana `useStoryState` **LocalStorage** (`persiana.story.v1`); invalid data normalized; settings +
  progress not mixed across users; `setProgress` clamps; per-slug. **No backend sync** (see Limitations).
- **Responsive:** Desktop/Tablet/Mobile; no overflow; aspect-ratio; touch; no hover dependence; `.st-desktop` hidden;
  mobile controls; `prefers-reduced-motion`; `st-mobile-seek`.
- **Performance:** no unnecessary re-renders; transform-only timeline; one `timeupdate`; cleanup; `preload=metadata`;
  no leaked listeners/timers; single sprite; cheap CSS; no new runtime deps.
- **Accessibility:** semantic `<button>`, `role=slider`, `aria-label/value*`, `aria-pressed/expanded/hidden/current`,
  `role=status/alert/dialog/menu`, `tabindex`, visible focus, `kbd`, `lang/dir`, contrast-friendly, state not color-only,
  reduced-motion; **no captions** (see Limitations).
- **Integration:** props-driven `story`/`next`; poster/src/sprite/qualities/chapters/location/creator/heritageSlug;
  `PLAYER_TIME_EVENT`; no global styles leakage; `.st-cinema-open` body; `@media`; `dir=ltr`; reusable; nothing else in
  the site changed.

## APIs

- Component props (unchanged). `Story` extended with optional `qualities`, `chapters`, `orientation`.
- Store: `setSettings`, `setProgress`, `recordView`, `readStoryState`, `PLAYBACK_RATES`, `SEEK_STEPS`, `DEFAULT_SETTINGS`.
- `StorySettings`: `autoNext, volume, muted, rate, seekStep, autoQuality, infoHidden`.
- Constants + pure utils re-exported from `video-player/*`.
- `PlayerSettingsPatch`, `QualitySource`, `QualitySelection`, `QUALITY_AUTO`.

## Extending

- **Add a rendition:** `story.qualities.push({label, src, height})`. Keep `story.src` as always-present fallback.
- **Add chapters:** `story.chapters`. 
- **Add a rate/step:** `PLAYBACK_RATES` / `SEEK_STEPS`.
- **New setting:** extend `StorySettings`, `DEFAULT_SETTINGS`, `normalise`, persist via `setSettings`.
- **Captions:** render `<track kind="subtitles" src=... srclang=...>`; wire `TextTrack`. (Not in scope; no captions were requested.)
- **Backend sync:** implement `PreferencesService`/`ProgressService`; keep `setSettings`/`setProgress` signatures; sync on
  `STORY_STATE_EVENT`. 
- **HLS:** currently one MP4 engine; HLS would need `hls.js` (not added; not requested).

## Testing

`npm run typecheck`, `npm run lint`, `npm run test`, `npm run build`, `npm run static:check`. Pure `utils.ts` are unit-
testable; no new tests added to `apps/web/tests`. Verified `fa`/`en`, no hero-video regression, no console errors, controls,
settings, mini, keyboard, no double source, no stale state.

## Limitations / browser notes

- **Quality `Auto` is NOT adaptive bitrate.** Sources are static MP4s, not HLS/DASH. `pickAutoQuality` chooses the best
  rendition for viewport/DPR + `navigator.connection` + `saveData`, re-evaluates on `change`, preserves position, and falls
  back once to the main source; it cannot lower bitrate *within* one file. Adding real ABR needs HLS (`hls.js`) or DASH —
  not installed (engine = current HTML5; no new dependencies added as requested). **Quality tiers listed are only those
  that exist.** 
- **Mini Player is in-page** (sticky/scroll + manual). **Cross-route keep-alive is NOT wired** because `<VideoPlayer>` is
  mounted inside page routes; persistent cross-route `<video>` requires a layout-level `CinematicPlayerProvider` rendered
  in `app/[locale]/layout` that owns one `<video>` (portal) and keeps it mounted across navigations. State is persisted
  (`setProgress`/`setSettings` + remount restore) so returning resumes; seamless continuous audio across routes needs that
  provider. Provided architecture is ready; routing not modified.
- **No captions/subtitles** (not requested; no `<track>` data); no chapter data shipped (schema ready); no backend user
  sync; no `motion`/`framer-motion`.
- `navigator.connection` is not in all browsers (guarded). PiP/Fullscreen can require a user gesture + secure context.
  Sprite preview requires `story.sprite`. Ambient color is poster-based, not pixel-sampled. Browser quirks (Safari iOS
  fullscreen/PiP/inline) handled defensively; not exhaustively tested on all listed browsers/devices in this environment.
