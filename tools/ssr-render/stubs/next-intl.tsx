import type { ReactNode } from 'react';
import { makeT } from './messages';
import { state } from './state';
export const useTranslations = (ns?: string) => makeT(ns);
export const useLocale = () => state.locale;
export const useMessages = () => ({});
export function NextIntlClientProvider({ children }: { children?: ReactNode }) { return <>{children}</>; }
