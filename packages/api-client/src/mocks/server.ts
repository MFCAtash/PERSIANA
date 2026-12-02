import { setupServer } from 'msw/node';
import { createHandlers } from './handlers';
/** Node (Vitest / Playwright global setup): server = createMockServer(); server.listen() */
export const createMockServer = (base?: string) => setupServer(...createHandlers(base));
