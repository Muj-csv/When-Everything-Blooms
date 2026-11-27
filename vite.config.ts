import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  define: { __BUILD__: JSON.stringify(new Date().toISOString()) },
  build: { target: 'es2022', sourcemap: true },
  test: { environment: 'node', include: ['tests/unit/**/*.test.ts'] },
});
