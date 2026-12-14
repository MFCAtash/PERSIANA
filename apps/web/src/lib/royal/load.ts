import 'server-only';
import { cache } from 'react';
import { loadRoyalArchive } from './load-core';
import type { Empire, King } from './types';

export const getRoyalArchive = cache(loadRoyalArchive);

export const getKings = (): King[] => getRoyalArchive().kings;
export const getEmpires = (): Empire[] => getRoyalArchive().empires;
export const getKingSlugs = (): string[] => getKings().map((k) => k.slug);
export const getEmpireSlugs = (): string[] => getEmpires().map((e) => e.slug);

export function getKing(slug: string): King | undefined {
  return getKings().find((k) => k.slug === slug);
}

export function getEmpire(slug: string): Empire | undefined {
  return getEmpires().find((e) => e.slug === slug);
}

export function kingsOfEmpire(slug: string): King[] {
  const ids = new Set(getEmpire(slug)?.kings ?? []);
  return getKings().filter((k) => ids.has(k.slug));
}

export function empireForKing(king: King): Empire | undefined {
  return getEmpire(king.meta.empire);
}
