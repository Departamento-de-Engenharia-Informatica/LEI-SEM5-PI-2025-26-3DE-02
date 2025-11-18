import { defineConfig, configDefaults } from 'vitest/config';
import * as path from 'path';

export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './src/test/setup.ts',
    css: true,
    coverage: {
      reporter: ['text', 'lcov'],
      exclude: [...(configDefaults.coverage?.exclude ?? []), 'src/test/**'],
    },
  },
});
