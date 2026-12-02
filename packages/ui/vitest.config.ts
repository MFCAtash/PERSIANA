import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'jsdom',
    include: ['tests/**/*.test.ts', 'tests/**/*.test.tsx'],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['src/**/*.stories.tsx', 'src/index.ts', 'src/mocks/browser.ts'],
      reporter: ['text', 'json-summary'],
      thresholds: { lines: 70, branches: 60, functions: 70, statements: 70 },
    },
  },
});
