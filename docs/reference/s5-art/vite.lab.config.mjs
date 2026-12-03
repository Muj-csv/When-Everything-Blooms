// Vite dev server for the S5 farm art lab (docs/reference/s5-art/farm-lab.html, tree-sheet.html). Serves the repo
// root (so the labs import the game's TypeScript directly) and public/ (the shipped pack bundles); its own cache dir
// so it never races another agent's dev server or dist/. tree-sheet.html also needs the RAW pack models, served by
// a read-only, allow-listed route (the same rule as tools/icons):  /packs/<pack>/<model>.glb
// Packs are untrusted data: only *.glb files are served, names are validated, nothing else is read or executed.
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const ASSETS = process.env.ISLA_ASSETS ?? '/home/claude/assets';
const PACKS = new Set(['nature', 'noel', 'golf', 'beach-2', 'castle-low-poly']);
const NAME = /^[a-z0-9][a-z0-9-]{0,63}$/;

function packRoute() {
  return {
    name: 'isla-pack-route',
    configureServer(server) {
      server.middlewares.use('/packs/', async (req, res) => {
        const m = /^\/([a-z0-9-]+)\/([a-z0-9-]+)\.glb$/.exec((req.url ?? '').split('?')[0]);
        if (!m || !PACKS.has(m[1]) || !NAME.test(m[2])) { res.statusCode = 404; res.end(); return; }
        try {
          const buf = await readFile(`${ASSETS}/${m[1]}/${m[1]}/${m[2]}.glb`);
          res.setHeader('Content-Type', 'model/gltf-binary');
          res.end(buf);
        } catch { res.statusCode = 404; res.end(); }
      });
    },
  };
}

export default defineConfig({
  root: fileURLToPath(new URL('../../..', import.meta.url)),
  cacheDir: '/tmp/isla-s5-vite-cache',
  logLevel: 'warn',
  plugins: [packRoute()],
  define: { __BUILD__: '"lab"', __VERSION__: '"lab"', __SHA__: '"lab"' },
  server: { port: 4193, strictPort: true, host: '127.0.0.1', hmr: false },
});
