import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts', 'tests/**/*.test.tsx'],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['src/**/*.stories.tsx', 'src/index.ts', 'src/mocks/browser.ts'],
      reporter: ['text', 'json-summary'],
      thresholds: { lines: 80, branches: 70, functions: 80, statements: 80 },
    },
  },
});
