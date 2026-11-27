// Vite dev server for the icon renderer (tools/icons). Serves the repo (so the page can import the
// character kit's TypeScript) plus a read-only, allow-listed route to the raw asset packs:
//   /packs/<pack>/<model>.glb  →  /home/claude/assets/<pack>/<pack>/<model>.glb
// Packs are untrusted data: only *.glb files are served, names are validated, nothing else is read.
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const ASSETS = process.env.ISLA_ASSETS ?? '/home/claude/assets';
const PACKS = new Set(['construction', 'beach-2', 'nature', 'noel', 'castle-low-poly', 'street-furniture', 'golf']);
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
  root: fileURLToPath(new URL('../..', import.meta.url)),
  cacheDir: '/tmp/isla-icons-vite-cache',
  logLevel: 'warn',
  plugins: [packRoute()],
  server: { port: 4191, strictPort: true, host: '127.0.0.1', hmr: false },
});
