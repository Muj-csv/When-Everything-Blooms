import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  define: { __BUILD__: JSON.stringify(new Date().toISOString()) },
  build: {
    target: 'es2022',
    sourcemap: true,
    rollupOptions: {
      input: {
        main: fileURLToPath(new URL('./index.html', import.meta.url)),
        character: fileURLToPath(new URL('./character.html', import.meta.url)),
      },
    },
  },
  test: { environment: 'node', include: ['tests/unit/**/*.test.ts'] },
});
