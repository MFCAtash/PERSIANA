import path from 'node:path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
      'server-only': path.resolve(__dirname, 'tests/stubs/server-only.ts'),
    },
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts', 'tests/**/*.test.tsx'],
    coverage: {
      provider: 'v8',
      include: ['src/lib/**/*.{ts,tsx}'], // logic only; pages/components are covered by Playwright + Storybook
      exclude: ['src/lib/content/mdx.tsx', 'src/lib/content/works.ts', 'src/lib/content/geo.ts', 'src/lib/content/index.ts', 'src/lib/media-manifest.ts'],
      reporter: ['text', 'json-summary'],
      thresholds: { lines: 70, branches: 60, functions: 70, statements: 70 },
    },
  },
});
