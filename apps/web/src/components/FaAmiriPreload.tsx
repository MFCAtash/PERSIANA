import { preload } from 'react-dom';

/**
 * Preloads Amiri Regular on the Persian works, kings and empires pages, where the
 * descriptive text (leads, card/hero summaries and detail body) uses Amiri at 20px.
 * Amiri faces use `font-display: optional`, so the preload is what makes the face
 * reliably land before first paint without slowing down unrelated routes or English pages.
 */
export function FaAmiriPreload() {
  preload('/fonts/web/Amiri-Regular.woff2', { as: 'font', type: 'font/woff2', crossOrigin: 'anonymous' });
  return null;
}
