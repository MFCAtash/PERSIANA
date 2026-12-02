// Shared helpers for token build + contrast check. No dependencies.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const loadSource = () => JSON.parse(readFileSync(resolve(ROOT, 'src/tokens.source.json'), 'utf8'));

export const hexToRgb = (hex) => {
  const h = hex.replace('#', '');
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
};
export const rgbToHex = (rgb) => '#' + rgb.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('').toUpperCase();
export const toLinear = (c) => { const s = c / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };
export const luminance = (rgb) => 0.2126 * toLinear(rgb[0]) + 0.7152 * toLinear(rgb[1]) + 0.0722 * toLinear(rgb[2]);
export const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
export const composite = (fg, alpha, bg) => fg.map((v, i) => v * alpha + bg[i] * (1 - alpha));

const ref = (v, prim) => {
  const m = /^\{(.+)\}$/.exec(v);
  if (!m) return v;
  if (!(m[1] in prim)) throw new Error(`Unknown primitive reference: ${v}`);
  return prim[m[1]];
};

/** Flatten a theme tree to { 'bg.canvas': { hex, alpha, refName } } */
export function flattenTheme(themeTree, prim) {
  const out = {};
  const walk = (node, path) => {
    if (typeof node === 'string') {
      out[path.join('.')] = { hex: ref(node, prim).toUpperCase(), alpha: 1, ref: /^\{(.+)\}$/.exec(node)?.[1] ?? null };
    } else if (node && typeof node === 'object' && 'base' in node && 'alpha' in node) {
      out[path.join('.')] = { hex: ref(node.base, prim).toUpperCase(), alpha: node.alpha, ref: /^\{(.+)\}$/.exec(node.base)?.[1] ?? null };
    } else {
      for (const [k, v] of Object.entries(node)) walk(v, [...path, k]);
    }
  };
  walk(themeTree, []);
  return out;
}

export const kebab = (s) => s.replace(/([a-z0-9])([A-Z])/g, '$1-$2').replace(/\./g, '-').toLowerCase();
export const remToPx = (v) => (v.endsWith('rem') ? parseFloat(v) * 16 : parseFloat(v));
