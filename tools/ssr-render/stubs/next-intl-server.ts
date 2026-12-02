import { allMessages, makeT } from './messages';
import { state } from './state';
export async function getTranslations(arg?: string | { locale?: string; namespace?: string }) {
  if (typeof arg === 'string') return makeT(arg);
  return makeT(arg?.namespace, arg?.locale ?? state.locale);
}
export async function getMessages() { return allMessages(state.locale); }
export async function getLocale() { return state.locale; }
export function setRequestLocale(l: 'fa' | 'en') { state.locale = l; }
export function getRequestConfig(fn: unknown) { return fn; }
