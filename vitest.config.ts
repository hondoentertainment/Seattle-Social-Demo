import { defineConfig } from 'vitest/config';
import path from 'path';

export default defineConfig({
  test: {
    environment: 'jsdom',
    globals: true,
    include: ['**/*.test.ts', '**/*.test.tsx'],
    coverage: { provider: 'v8', reporter: ['text', 'html'], exclude: ['node_modules', '**/*.test.*'] },
    env: { TZ: 'America/Los_Angeles' },
  },
  resolve: {
    alias: { '@': path.resolve(__dirname, '.') },
  },
});
