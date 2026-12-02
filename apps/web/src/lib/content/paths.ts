import path from 'node:path';

/** Repository content folder. Override with PERSIANA_CONTENT_DIR (CI / Docker). */
export const CONTENT_DIR = process.env.PERSIANA_CONTENT_DIR
  ? path.resolve(process.env.PERSIANA_CONTENT_DIR)
  : path.resolve(process.cwd(), '..', '..', 'content');
export const HERITAGE_DIR = path.join(CONTENT_DIR, 'heritage');
export const workDir = (slug: string): string => path.join(HERITAGE_DIR, slug);
