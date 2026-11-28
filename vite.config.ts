import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

// Build tag (ARCHITECTURE §18): version from package.json, short commit sha (Vercel's env first, then git), time.
const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string };
const sha = ((): string => {
  const env = process.env.VERCEL_GIT_COMMIT_SHA;
  if (env) return env.slice(0, 7);
  try { return execSync('git rev-parse --short=7 HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); } catch { return ''; }
})();

export default defineConfig({
  base: './',
  define: { __BUILD__: JSON.stringify(new Date().toISOString()), __VERSION__: JSON.stringify(pkg.version), __SHA__: JSON.stringify(sha) },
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
