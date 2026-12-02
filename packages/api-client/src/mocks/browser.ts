import { setupWorker } from 'msw/browser';
import { createHandlers } from './handlers';
/** Browser (dev): requires public/mockServiceWorker.js — generate once with `npx msw init apps/web/public --save`. */
export const createMockWorker = (base?: string) => setupWorker(...createHandlers(base));
