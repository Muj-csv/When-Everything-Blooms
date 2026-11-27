// Boot entry. Phase 2: S1 render/perf spike (ARCHITECTURE §22). Capability check → S1 app → debug hooks.
import { parseFlags } from './render/flags';

const DEV = import.meta.env.MODE !== 'production';

function stamp(text: string): void {
  const el = document.createElement('div');
  el.textContent = text;
  el.style.cssText = 'position:fixed;left:8px;bottom:8px;font:12px system-ui;color:#334;opacity:.7;pointer-events:none';
  document.body.appendChild(el);
}

async function boot(): Promise<void> {
  const flags = parseFlags(location.search, DEV);
  const probe = document.createElement('canvas').getContext('webgl2');
  if (!probe) {
    stamp('This browser has no WebGL 2, so the island cannot be drawn here.');
    return;
  }
  const touch = matchMedia('(pointer: coarse)').matches;
  const { createS1App } = await import('./render/s1App');
  const app = await createS1App(flags, touch);
  if (!flags.nohud) stamp(`When Everything Blooms · S1 spike · ${import.meta.env.MODE} · ${__BUILD__}`);
  if (flags.packs) console.info('[isla] ?packs=1: no pack pipeline output is loaded in S1 (licences UNVERIFIED); greybox only.');

  const label = flags.label;
  const config = {
    fovDeg: app.rig.cfg.fovDeg, pitchDeg: app.rig.cfg.pitchDeg, yawDeg: app.rig.cfg.yawDeg,
    vfovUsedDeg: Math.round(app.rig.lens.vfovDeg * 100) / 100, zoomTiles: app.rig.cfg.zoomSteps[app.rig.cfg.zoomIndex],
    touch, occ: flags.occ, material: 'MeshStandardMaterial+regionTint (onBeforeCompile)', shadowMap: 1024, mode: import.meta.env.MODE,
  };
  const bench = async (seconds = flags.benchSeconds): Promise<unknown> => {
    const { runBench } = await import('./debug/bench');
    return runBench({
      renderer: app.renderer, scene: app.scene, camera: app.rig.camera, label, config,
      setPath: app.setPath, onFrame: app.onFrame, buckets: app.buckets,
      renderWithShadow: () => app.renderOnce(true), renderPlain: () => app.renderOnce(false),
      extra: () => ({ ...app.stats(), fxEvents: app.fx.events.map((e) => ({ kind: e.kind, cpuMs: Math.round(e.ms * 1000) / 1000 })), fxFrames: app.fxHitches }),
    }, seconds);
  };
  const taptest = async (): Promise<unknown> => {
    const { runTapTest } = await import('./debug/taptest');
    return runTapTest({
      map: app.map, camera: app.rig.camera, canvas: app.renderer.domElement, terrain: app.terrain.meshes,
      pose: (x, z) => { app.setFocus(x + 0.5, z + 0.5); app.renderOnce(false); },
      tapAt: app.tapAt, config, label,
    });
  };

  if (DEV) {
    (window as unknown as { __isla: unknown }).__isla = {
      ready: Promise.resolve(true), flags, config, bench, taptest,
      release: () => app.release.start(), releaseSeek: (ms: number) => app.release.seek(ms),
      setFocus: (x: number, z: number) => app.setFocus(x, z), zoom: (i: number) => app.rig.setZoomIndex(i),
      stats: () => app.stats(), renderOnce: () => app.renderOnce(false),
      ring: (x: number, z: number) => app.ringAt(x, z),
      fx: (op: 'start' | 'expire') => { if (op === 'start') app.fx.start(31, 38, 2); else app.fx.expire(); return app.fx.events.at(-1); },
    };
  }
  document.body.dataset.islaReady = '1';
  if (flags.taptest) await taptest();
  if (flags.bench) await bench();
}

void boot();
