import { state } from './state';
import fa from '../../../apps/web/messages/fa.json';
import en from '../../../apps/web/messages/en.json';

const ALL = { fa, en } as Record<string, any>;
const get = (o: any, path: string) => path.split('.').reduce((a, k) => (a == null ? undefined : a[k]), o);
const fmt = (s: string, v?: Record<string, unknown>) => (v ? s.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? `{${k}}`)) : s);

export function makeT(ns: string | undefined, locale: string = state.locale) {
  const root = ns ? get(ALL[locale], ns) : ALL[locale];
  const t: any = (key: string, values?: Record<string, unknown>) => {
    const m = get(root, key);
    return typeof m === 'string' ? fmt(m, values) : `${ns ?? ''}.${key}`; // like next-intl: show the missing key
  };
  t.raw = (key: string) => get(root, key);
  t.has = (key: string) => get(root, key) !== undefined;
  return t;
}
export const allMessages = (locale: string) => ALL[locale];
