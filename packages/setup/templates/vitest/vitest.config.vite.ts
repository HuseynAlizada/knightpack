import { defineConfig, mergeConfig } from 'vitest/config';

import viteConfig from './vite.config';

export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      css: false,
      globals: true,
      environment: 'jsdom',
      setupFiles: ['./{{SRC}}tests/setup.ts'],
    },
  }),
);
