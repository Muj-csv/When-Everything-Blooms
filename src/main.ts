// Boot entry, build 0.3 round A: capability check → save load → island view + sim → debug HUD + autosave → build
// tag → test hooks.
import { parseFlags } from './render/flags';
import { CLOCK } from './data/time';
import { ISLAND_TILES } from './world/islandMap';
import { noStore, openSlotStore, readFileText, SaveManager } from './save/browser';
import { parseSave, saveToJson } from './save/serialize';
import { SaveError } from './save/schema';

const DEV = import.meta.env.MODE !== 'production';

function stamp(text: string): void {
  const el = document.createElement('div');
  el.textContent = text;
  el.style.cssText = 'position:fixed;left:8px;bottom:8px;font:12px system-ui;color:#334;opacity:.7;pointer-events:none';
  document.body.appendChild(el);
}

/** Small build tag (ARCHITECTURE §18): "0.2 · <sha>", or the build time when there is no sha. */
function buildTag(): void {
  const el = document.createElement('div');
  const [maj, min] = __VERSION__.split('.');
  el.textContent = `${maj}.${min} · ${__SHA__ || __BUILD__.slice(0, 16).replace('T', ' ')}`;
  el.title = `When Everything Blooms ${__VERSION__} · ${__SHA__ || 'no sha'} · built ${__BUILD__}`;
  el.dataset.buildTag = '1';
  el.style.cssText = 'position:fixed;left:calc(6px + env(safe-area-inset-left));bottom:calc(4px + env(safe-area-inset-bottom));font:10px/1 system-ui;color:#2a2a33;opacity:.45;pointer-events:none;user-select:none';
  document.body.appendChild(el);
}

async function boot(): Promise<void> {
  // Flags come from ?query or #hash (hash works inside sandboxed/embedded hosts such as the artifact page).
  const flags = parseFlags(`${location.search.slice(1)}&${location.hash.slice(1)}`, DEV);
  const probe = document.createElement('canvas').getContext('webgl2');
  if (!probe) {
    stamp('This browser has no WebGL 2, so the island cannot be drawn here.');
    return;
  }
  const touch = matchMedia('(pointer: coarse)').matches;
  const q = new URLSearchParams(`${location.search.slice(1)}&${location.hash.slice(1)}`);
  const artPlaceholder = q.get('art') === 'placeholder' || q.get('farmfx') === 'placeholder';
  // Save v1 (ARCHITECTURE §14): IndexedDB (localStorage fallback). `?fresh=1` (dev/test) ignores the stored save
  // and never writes, for clean smoke runs.
  const fresh = DEV && q.get('fresh') === '1';
  const saves = new SaveManager(fresh ? noStore : await openSlotStore(), ISLAND_TILES, { version: __VERSION__, sha: __SHA__ || 'dev' });
  const loaded = await saves.load();
  const { createS1App } = await import('./render/s1App');
  let app: Awaited<ReturnType<typeof createS1App>>;
  try {
    app = await createS1App(flags, touch, { dev: DEV, save: loaded.save, artPlaceholder });
  } catch (err) {
    console.error('[isla] boot failed', err);
    stamp(`The island could not load (${err instanceof Error ? err.message : String(err)}). Try again, or add #grey=1.`);
    return;
  }
  if (!flags.nohud) buildTag();

  // Autosave (GAME_DESIGN §3, ARCHITECTURE §14): canonical on waking (after sleep / the doze) and every
  // CLOCK.autosaveEveryGameHours game hours; a suspend snapshot when the tab is hidden. Always between sim steps.
  const st = app.sim.state;
  app.onSimEvent((ev) => {
    if (ev.e === 'dayStarted') { void saves.saveCanonical(st); void saves.askPersist(); }
    else if (ev.e === 'timeTick' && ev.minute % (CLOCK.autosaveEveryGameHours * 60) === 0) void saves.saveCanonical(st);
  });
  const suspend = (): void => { void saves.saveSuspend(st); };
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') suspend(); });
  window.addEventListener('pagehide', suspend);
  const saveLabel = (): string => ({ idle: loaded.source === 'none' ? 'New game' : 'Resumed', saving: 'Saving…', saved: 'Saved', failed: 'Save failed', readOnly: 'Read-only (save kept)', noStorage: 'Not saving' } as const)[saves.status];
  const importText = (text: string): string | null => {
    try {
      const save = saves.parseImport(text);
      app.loadSave(save);
      void saves.saveCanonical(st);
      return null;
    } catch (e) {
      return e instanceof SaveError ? e.message : String(e);
    }
  };

  // TEMPORARY debug HUD (round A): clock, hotbar, sheets. Lazy so the real UI can replace it without touching boot.
  let hud: import('./ui/debug/debugHud').DebugHud | null = null;
  if (!flags.nohud) {
    const { DebugHud } = await import('./ui/debug/debugHud');
    hud = new DebugHud({
      sim: app.sim,
      send: (cmd) => { app.sim.dispatch(cmd); },
      doorTile: (id) => app.doorTile(id),
      exportSave: () => saves.exportFile(st),
      importSave: async (file) => { try { return importText(await readFileText(file)); } catch (e) { return String(e instanceof Error ? e.message : e); } },
      saveStatus: saveLabel,
    });
    const h = hud;
    app.onSimEvent((ev) => h.onEvent(ev));
    app.onFrame((f) => h.update(f.t));
    if (loaded.blocked) h.say(`Your save could not be opened here (${loaded.blocked.message}). It is kept; this session will not save.`);
  }

  const label = flags.label;
  const config = {
    ...app.rig.describe(),
    touch, occ: flags.occ, props: app.mode, material: 'MeshStandardMaterial+regionTint (onBeforeCompile)', shadowMap: 1024, mode: import.meta.env.MODE,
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
      camera: () => ({ ...app.rig.describe(), zoomIndex: app.rig.zoomIndex, zoomVisibleTiles: app.rig.zoomVisibleTiles, focus: app.rig.focus.toArray(),
        viewport: [window.innerWidth, window.innerHeight] }),
      stats: () => app.stats(), renderOnce: () => app.renderOnce(false),
      ring: (x: number, z: number) => app.ringAt(x, z),
      fx: (op: 'start' | 'expire') => { if (op === 'start') app.fx.start(31, 38, 2); else app.fx.expire(); return app.fx.events.at(-1); },
      // Sim hooks (ARCHITECTURE §19): Commands, state, events are observable for smoke tests.
      dispatch: (cmd: Parameters<typeof app.sim.dispatch>[0]) => app.sim.dispatch(cmd),
      state: () => {
        const p = app.sim.state.player;
        return { tick: app.sim.state.tick, x: p.x, z: p.z, facing: p.facing, tile: app.sim.playerTile(), idle: app.sim.idle, action: p.action, jobs: p.jobs.length, path: p.path.slice(p.pathI) };
      },
      hash: () => app.sim.hash(),
      tileFlags: (i: number) => app.map.flags[i],
      verbAt: (i: number) => app.sim.verbAt(i),
      tileToScreen: (x: number, z: number) => app.tileToScreen(x, z),
      playerVisible: (v: boolean) => { app.setPlayerVisible(v); app.renderOnce(false); },
      zoomIndex: () => app.rig.zoomIndex,
      sent: () => app.controls.sent,
      log: () => app.sim.log.slice(-50),
      // 0.3 round A hooks: farm, clock, economy and saves.
      farm: () => {
        const f = app.sim.state;
        return {
          day: f.clock.day, minute: f.clock.minute, held: f.clock.holds, label: app.sim.clockLabel(), coins: f.coins,
          selected: f.player.selected, bag: f.bag.slots.filter(Boolean), sellBox: f.sellBox.slots.filter(Boolean),
          crops: [...f.crops.entries()].map(([i, c]) => ({ i, ...c })), almanac: f.almanac, impl: app.farm.impl,
          sheet: hud?.sheetOpen ?? null, saveStatus: saves.status, store: saves.store.kind, canonicalSaves: saves.canonicalSaves,
        };
      },
      clockSample: () => app.farm.clockSample(),
      doorTile: (id: 'bed' | 'stall' | 'sellBox') => app.doorTile(id),
      saveNow: () => saves.saveCanonical(st),
      suspendNow: () => saves.saveSuspend(st),
      exportSave: () => saveToJson(saves.snapshot(st)),
      loadSave: (json: string) => importText(json),
      parseOnly: (json: string) => { try { parseSave(json, ISLAND_TILES); return null; } catch (e) { return String(e); } },
      readStored: (key: 'current' | 'suspend' | 'bak0') => saves.store.get(key),
    };
  }
  if (!flags.nohud) testMenu(flags.cam, flags.k);
  document.body.dataset.islaReady = '1';
  if (flags.taptest) await taptest();
  if (flags.bench) await bench();
}

void boot();

/** Phone-friendly test menu: each button reloads with hash flags (no typing URLs on a phone). */
function testMenu(cam: 'stardew' | 'iso', k: number | null): void {
  const wrap = document.createElement('div');
  wrap.style.cssText = 'position:fixed;right:8px;top:8px;font:13px system-ui;z-index:10;display:flex;flex-direction:column-reverse;align-items:flex-end;gap:6px';
  const panel = document.createElement('div');
  panel.style.cssText = 'display:none;background:#fffdf7;border:1px solid #b9b1a0;border-radius:10px;padding:10px;max-width:240px;max-height:calc(100vh - 70px);overflow-y:auto;box-shadow:0 2px 10px #0002';
  const label = document.createElement('input');
  label.placeholder = 'device label, e.g. iphone-13';
  label.value = new URLSearchParams(location.hash.slice(1)).get('label') ?? '';
  label.style.cssText = 'width:100%;box-sizing:border-box;margin-bottom:8px;padding:8px;font:inherit;border:1px solid #ccc;border-radius:6px';
  panel.appendChild(label);
  const go = (flags: string) => () => {
    const l = label.value.trim().replace(/[^\w-]/g, '-').slice(0, 40);
    location.hash = flags + (l ? `&label=${l}` : '');
    location.reload();
  };
  // D-041 comparison round: the camera toggle keeps the other camera one tap away; FOV/pitch only exist in the
  // diorama (iso) rig, so those buttons show only there.
  const keep = cam === 'iso' ? 'cam=iso&' : (k !== null ? `k=${k}&` : '');
  const items: [string, string][] = [
    [`Camera: Stardew / Diorama (now ${cam === 'iso' ? 'Diorama' : 'Stardew'})`, cam === 'iso' ? '' : 'cam=iso'],
    ...(cam === 'iso'
      ? [['Camera FOV 20°', 'cam=iso&fov=20'], ['Camera FOV 22° (default)', 'cam=iso&fov=22'], ['Camera FOV 25°', 'cam=iso&fov=25'],
        ['Camera FOV 30°', 'cam=iso&fov=30'], ['Pitch 35°', 'cam=iso&pitch=35']] as [string, string][]
      : [['Stardew height k 1.0 (default)', ''], ['Stardew height k 0.8', 'k=0.8']] as [string, string][]),
    ['Run benchmark (25 s, don\'t touch)', `${keep}bench`], ['Run tap test', `${keep}taptest=1`], ['Play the Exhale (release)', `${keep}release=1`],
    ['Jar FX demo', `${keep}fx=1`], ['Greybox props (compare)', `${keep}grey=1`], ['Greybox benchmark', `${keep}grey=1&bench`], ['Reset', ''],
  ];
  for (const [text, flags] of items) {
    const b = document.createElement('button');
    b.textContent = text;
    b.style.cssText = 'display:block;width:100%;margin:4px 0;padding:10px;font:inherit;border:1px solid #b9b1a0;border-radius:8px;background:#f4efe3;text-align:left';
    b.onclick = go(flags);
    panel.appendChild(b);
  }
  const toggle = document.createElement('button');
  toggle.textContent = 'Test';
  toggle.style.cssText = 'padding:10px 16px;font:600 14px system-ui;border-radius:20px;border:1px solid #8a8170;background:#fffdf7';
  toggle.onclick = () => { panel.style.display = panel.style.display === 'none' ? 'block' : 'none'; };
  wrap.append(panel, toggle);
  document.body.appendChild(wrap);
}
