// S1 spike composition (ARCHITECTURE §22): island terrain, real pack props (D-037; `?grey=1` = greybox
// stand-ins), camera rig, region tint, occlusion, picking, jar fx, actors, bench and tap-test hooks.
// Throwaway glue; the rig, terrain, chunk code, asset library and pack prop view it uses are kept.
import {
  Color, DirectionalLight, Fog, HemisphereLight, MeshStandardMaterial, type Object3D, PCFShadowMap, Raycaster,
  Scene, Vector2, Vector3, WebGLRenderer,
} from 'three';
import { buildIslandMap, tileIndex, type TileMap } from '../world/islandMap';
import { placePropsReport, type Prop } from '../world/props';
import { type AssetManifest, lookupFromManifest } from '../data/assetManifest';
import { REGION_INDEX } from '../world/regions';
import type { PickResult } from '../world/pick';
import { defaultCameraConfig, IsoCameraRig } from './cameraRig';
import { TerrainView } from './terrain';
import { greyFadeSink, PropsView } from './props';
import { PackPropsView } from './packProps';
import { fetchManifest, loadAssetLibrary } from './assetLibrary';
import { createWorldUniforms, patchWithRegionTint, type WorldUniforms } from './regionTint';
import { applyS1Looks, ReleaseTween } from './seasons';
import { Occlusion } from './occlusion';
import { FxLayer } from './fxLayer';
import { type ActorLayer, ActorsView } from './actors';
import { CharacterActorsView } from './characterActors';
import { NPC_SPOTS } from '../../content/maps/island-s1';
import { clientToNdc, pickNdc } from './picking';
import type { Flags } from './flags';
import type { FrameSample } from '../debug/bench';

const now = (): number => performance.now();
const SUN = new Vector3(-0.45, 1, 0.35).normalize();
const SKY = 0xd7e6e4;

export interface S1App {
  map: TileMap; props: Prop[]; rig: IsoCameraRig; renderer: WebGLRenderer; scene: Scene;
  uniforms: WorldUniforms; terrain: TerrainView; propsView: PropsView; packView: PackPropsView | null; actors: ActorLayer; fx: FxLayer;
  manifest: AssetManifest; mode: 'packs' | 'grey';
  occlusion: Occlusion; release: ReleaseTween;
  tapAt(clientX: number, clientY: number): PickResult | null;
  setFocus(x: number, z: number): void;
  ringAt(x: number, z: number): void;
  setPath(fn: ((t: number) => { x: number; z: number }) | null): void;
  onFrame(fn: (s: FrameSample) => void): () => void;
  renderOnce(withShadow: boolean): { calls: number; tris: number };
  buckets(): Record<string, Object3D[]>;
  stats(): Record<string, unknown>;
  firstFrameMs: number;
  fxHitches: { kind: string; frameMs: number; cpuMs: number }[];
}

export async function createS1App(flags: Flags, touch: boolean): Promise<S1App> {
  const tBoot = now();
  const manifest = await fetchManifest();
  const tManifest = now();
  const map = buildIslandMap();
  const placed = placePropsReport(map, lookupFromManifest(manifest), 7);
  const props = placed.props;
  if (placed.unknownIds.length || placed.skippedPlaced.length) console.warn('[isla] placement:', placed);
  const tWorld = now();

  const renderer = new WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, flags.dpr ?? (touch ? 1.5 : 2)));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.shadowMap.autoUpdate = false; // refit on demand (ARCHITECTURE §7)
  document.body.appendChild(renderer.domElement);

  const scene = new Scene();
  scene.background = new Color(SKY);
  scene.fog = new Fog(SKY, 40, 120);
  const uniforms = createWorldUniforms(map);
  applyS1Looks(uniforms);

  const terrainMat = patchWithRegionTint(new MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 }), uniforms);
  const propMat = patchWithRegionTint(new MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0 }), uniforms);
  const terrain = new TerrainView(map, terrainMat, now);
  const tTerrain = now();
  let mode: 'packs' | 'grey' = flags.grey ? 'grey' : 'packs';
  let packView: PackPropsView | null = null;
  let lib: Awaited<ReturnType<typeof loadAssetLibrary>> | null = null;
  let loadMs: Record<string, number> = {};
  const tLoad0 = now();
  if (mode === 'packs') {
    try {
      const needed = new Set(props.map((p) => p.asset).filter((a): a is string => a !== null));
      needed.add('lantern'); // Corwin's lantern (attachment, not placed on the map)
      lib = await loadAssetLibrary(manifest, uniforms, needed, now);
      loadMs = lib.timings;
      packView = new PackPropsView(props, lib, manifest);
      scene.add(packView.group);
    } catch (err) {
      console.error('[isla] pack bundles failed to load; falling back to greybox props', err);
      mode = 'grey';
      lib = null;
    }
  }
  const tLoad = now() - tLoad0;
  // Greybox stand-ins draw everything in grey mode, and only the code-built crops in pack mode.
  const propsView = new PropsView(mode === 'grey' ? props : props.filter((p) => p.asset === null), propMat);
  scene.add(terrain.group, terrain.water, propsView.group);

  const hemi = new HemisphereLight(0xe9f1ff, 0x6a6458, 1.25);
  const sun = new DirectionalLight(0xfff0cd, 2.4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.03;
  scene.add(hemi, sun, sun.target);

  // Characters (D-038) by default; capsules in the greybox fallback.
  const actors: ActorLayer = mode === 'grey' ? new ActorsView() : new CharacterActorsView(lib);
  scene.add(actors.group, actors.ring);
  const occlusion = new Occlusion(map, props, packView ? [packView, greyFadeSink(propsView)] : [greyFadeSink(propsView)], now);
  occlusion.enabled = flags.occ === 'both';
  actors.silhouette.visible = flags.occ !== 'off';
  const fx = new FxLayer(map, uniforms, now);
  scene.add(fx.emitter);
  const release = new ReleaseTween(uniforms, 52.5, 26.5, farthestFrom(map, 52.5, 26.5, [REGION_INDEX.winter, REGION_INDEX.winterPocket]));

  const rig = new IsoCameraRig(defaultCameraConfig(touch, { minX: 4, minZ: 4, maxX: map.width - 4, maxZ: map.depth - 6 }));
  rig.cfg.fovDeg = flags.fov; rig.cfg.pitchDeg = flags.pitch;
  if (flags.zoom !== null) rig.setZoomIndex(Math.round(flags.zoom));
  rig.setViewport(window.innerWidth, window.innerHeight);

  // Player + clones.
  const player = { x: 33.5, z: 39.5, tx: 33.5, tz: 39.5 };
  if (flags.focus) { player.x = player.tx = flags.focus.x + 0.5; player.z = player.tz = flags.focus.z + 0.5; }
  const heightAt = (x: number, z: number): number => {
    const ix = Math.floor(x), iz = Math.floor(z);
    if (ix < 0 || iz < 0 || ix >= map.width || iz >= map.depth) return 0;
    return Math.max(0, map.height[tileIndex(map, ix, iz)] ?? 0);
  };
  actors.placeClones(NPC_SPOTS.map((n) => ({ id: n.id, x: n.x, y: heightAt(n.x, n.z), z: n.z, yaw: n.yawDeg === undefined ? undefined : (n.yawDeg * Math.PI) / 180 })));
  actors.player.position.set(player.x, heightAt(player.x, player.z), player.z);
  rig.snapTo(player.x, actors.player.position.y, player.z);

  // Shadow refit (S1 finding 2 ruling): a square ortho box around the focus covering the visible ground plus
  // SHADOW_PAD metres, refit when the focus has moved REFIT_MOVE m or the zoom changed, and never faster than
  // REFIT_HZ. On the refit frame the pack view culls casters against the shadow box, not the view.
  const SHADOW_PAD = 6, REFIT_MOVE = 3, REFIT_HZ = 4;
  const corner = new Vector3(), ray = new Raycaster(), nd = new Vector2();
  let lastZoom = -1;
  let lastRefitAt = -1e9;
  let refits = 0;
  let refitMinMs = Infinity;
  let pendingShadowCull = false;
  const fitShadow = (): void => {
    const cam = rig.camera, f = rig.focus;
    let r = 4;
    for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) {
      ray.setFromCamera(nd.set(x, y), cam);
      const d = ray.ray.direction, o = ray.ray.origin;
      const t = d.y < -1e-3 ? (o.y - f.y) / -d.y : cam.far;
      corner.copy(o).addScaledVector(d, Math.min(t, cam.far));
      r = Math.max(r, Math.hypot(corner.x - f.x, corner.z - f.z));
    }
    r = Math.min(r + SHADOW_PAD, 64);
    const sc = sun.shadow.camera;
    sc.left = -r; sc.right = r; sc.top = r; sc.bottom = -r; sc.near = 1; sc.far = 100;
    sc.updateProjectionMatrix();
    sun.position.copy(f).addScaledVector(SUN, 45);
    sun.target.position.copy(f);
    sun.target.updateMatrixWorld();
    // Bring the shadow camera up to date now (three would only do it inside render), so the refit-frame cull
    // tests casters against this refit's box, not the previous one.
    sun.updateMatrixWorld();
    sun.shadow.updateMatrices(sun);
    renderer.shadowMap.needsUpdate = true;
    pendingShadowCull = true;
    rig.markShadowRefit();
    lastZoom = rig.cfg.zoomIndex;
    const tNow = now();
    if (refits > 0) refitMinMs = Math.min(refitMinMs, tNow - lastRefitAt);
    lastRefitAt = tNow;
    refits++;
  };
  // Occluder dither is limited to a soft screen-space circle around the player (≈1.75 tiles) and to fragments
  // nearer the camera than the player (regionTint FRAG_DITHER reads uIslaPlayer).
  const DITHER_RADIUS_M = 1.75;
  const pc = new Vector3(), pr = new Vector3(), right = new Vector3();
  const updateDitherCircle = (): void => {
    const cam = rig.camera, el = renderer.domElement;
    cam.updateMatrixWorld();
    pc.set(actors.player.position.x, actors.player.position.y + 0.55, actors.player.position.z);
    right.setFromMatrixColumn(cam.matrixWorld, 0).normalize();
    pr.copy(pc).addScaledVector(right, DITHER_RADIUS_M);
    const viewZ = -pc.clone().applyMatrix4(cam.matrixWorldInverse).z;
    pc.project(cam); pr.project(cam);
    const sx = (pc.x * 0.5 + 0.5) * el.width, sy = (pc.y * 0.5 + 0.5) * el.height;
    const r = Math.hypot((pr.x - pc.x) * 0.5 * el.width, (pr.y - pc.y) * 0.5 * el.height);
    uniforms.uIslaPlayer.value.set(sx, sy, r, viewZ - 0.4);
  };
  // Shadow proxies and terrain skirts live on layer 1, which only the shadow camera renders.
  sun.shadow.camera.layers.enable(1);
  /** Per-instance culling for the pack view; on a refit frame casters use the shadow box. */
  const cullProps = (): void => {
    if (!packView) return;
    packView.cull(rig.camera, now, pendingShadowCull ? sun.shadow.camera : null, REFIT_MOVE + 1);
    pendingShadowCull = false;
  };

  // Input: tap/click → tile → ring + walk; WASD; wheel / +- / buttons for zoom.
  const tapAt = (clientX: number, clientY: number): PickResult | null => {
    const n = clientToNdc(renderer.domElement, clientX, clientY);
    return pickNdc(map, rig.camera, n.x, n.y);
  };
  const ringTo = (p: PickResult): void => {
    const top = map.height[p.i]! < 0 ? -0.15 : map.height[p.i]!;
    actors.ring.position.set(p.x + 0.5, top + 0.03, p.z + 0.5);
    actors.ring.visible = true;
  };
  let down: { x: number; y: number; t: number } | null = null;
  const el = renderer.domElement;
  el.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY, t: now() }; });
  el.addEventListener('pointerup', (e) => {
    if (!down) return;
    const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y), held = now() - down.t;
    down = null;
    if (moved > 12 || held > 600) return;
    const p = tapAt(e.clientX, e.clientY);
    if (!p) return;
    ringTo(p);
    if ((map.height[p.i] ?? -1) >= 0) { player.tx = p.x + 0.5; player.tz = p.z + 0.5; }
  });
  el.addEventListener('wheel', (e) => { rig.zoomBy(e.deltaY > 0 ? 1 : -1); e.preventDefault(); }, { passive: false });
  const keys = new Set<string>();
  window.addEventListener('keydown', (e) => {
    keys.add(e.key.toLowerCase());
    if (e.key === '-' ) rig.zoomBy(1);
    if (e.key === '=' || e.key === '+') rig.zoomBy(-1);
  });
  window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
  if (!flags.nohud) addZoomButtons(rig);

  window.addEventListener('resize', () => {
    renderer.setSize(window.innerWidth, window.innerHeight);
    rig.setViewport(window.innerWidth, window.innerHeight);
    fitShadow();
  });

  // Pre-compile every program behind the (absent) loading screen, then time the first real frame.
  const tCompile0 = now();
  fitShadow();
  cullProps();
  updateDitherCircle();
  await renderer.compileAsync(scene, rig.camera);
  const tCompile = now() - tCompile0;
  const tf0 = now();
  renderer.render(scene, rig.camera);
  renderer.getContext().finish();
  const firstFrameMs = now() - tf0;
  console.log(`[isla] boot (${mode}): manifest ${(tManifest - tBoot).toFixed(1)} ms, packs ${tLoad.toFixed(1)} ms, world ${(tWorld - tManifest).toFixed(1)} ms, terrain ${(tTerrain - tWorld).toFixed(1)} ms (${terrain.builds} chunks), compileAsync ${tCompile.toFixed(1)} ms, first frame ${firstFrameMs.toFixed(1)} ms`);

  const hooks = new Set<(s: FrameSample) => void>();
  let path: ((t: number) => { x: number; z: number }) | null = null;
  let pathT0 = 0;
  const fxHitches: { kind: string; frameMs: number; cpuMs: number }[] = [];
  let pendingFx: string | null = null;
  const fxCycle = { t: 0, phase: 0 };
  let last = now();
  let tSec = 0;
  let releaseAt = flags.release ? 1.5 : -1;

  const step = (ts: number): void => {
    const t0 = now();
    const rawMs = Math.max(0, ts - last);
    const dtMs = Math.min(100, rawMs);
    last = ts;
    const dt = dtMs / 1000;
    tSec += dt;
    // Movement.
    if (path) {
      const p = path(tSec - pathT0); player.tx = p.x; player.tz = p.z;
      player.x = p.x; player.z = p.z;
    } else {
      let mx = 0, mz = 0;
      if (keys.has('w') || keys.has('arrowup')) { mx -= 1; mz -= 1; }
      if (keys.has('s') || keys.has('arrowdown')) { mx += 1; mz += 1; }
      if (keys.has('a') || keys.has('arrowleft')) { mx -= 1; mz += 1; }
      if (keys.has('d') || keys.has('arrowright')) { mx += 1; mz -= 1; }
      if (mx !== 0 || mz !== 0) {
        const l = Math.hypot(mx, mz); player.tx = player.x + (mx / l) * 0.5; player.tz = player.z + (mz / l) * 0.5;
      }
      const ex = player.tx - player.x, ez = player.tz - player.z, el2 = Math.hypot(ex, ez);
      const sp = 4 * dt;
      if (el2 > 1e-4) { const k = Math.min(1, sp / el2); player.x += ex * k; player.z += ez * k; }
    }
    const vx = dt > 0 ? (player.x - actors.player.position.x) / dt : 0, vz = dt > 0 ? (player.z - actors.player.position.z) / dt : 0;
    actors.player.position.set(player.x, heightAt(player.x, player.z), player.z);
    rig.update(dt, player.x, actors.player.position.y, player.z);
    occlusion.update(dt, player.x, player.z);
    actors.cull(rig.camera);
    actors.update(tSec, dt, vx, vz);
    actors.frame(tSec, rig.focus, renderer.domElement.width, renderer.domElement.height);
    updateDitherCircle();
    // Jar fx timer: start at 3 s, expire at 13 s, every 20 s.
    if (flags.fx) {
      fxCycle.t += dt;
      if (fxCycle.phase === 0 && fxCycle.t >= 3) { fx.start(31, 38, 2); fxCycle.phase = 1; pendingFx = 'start'; }
      else if (fxCycle.phase === 1 && fxCycle.t >= 13) { fx.expire(); fxCycle.phase = 2; pendingFx = 'expire'; }
      else if (fxCycle.t >= 20) { fxCycle.t = 0; fxCycle.phase = 0; }
    }
    fx.update(dt);
    if (releaseAt >= 0 && tSec >= releaseAt) { release.start(); releaseAt = -1; }
    release.update(dtMs);
    if ((rig.movedSinceRefit > REFIT_MOVE || rig.cfg.zoomIndex !== lastZoom) && now() - lastRefitAt >= 1000 / REFIT_HZ) fitShadow();
    cullProps();
    const fog = scene.fog as Fog;
    fog.near = rig.lens.distance + 6; fog.far = rig.lens.distance + 70;
    renderer.render(scene, rig.camera);
    const cpu = now() - t0;
    const s: FrameSample = { t: ts, dt: rawMs, cpu, occ: occlusion.lastMs, calls: renderer.info.render.calls, tris: renderer.info.render.triangles };
    if (pendingFx) { fxHitches.push({ kind: pendingFx, frameMs: Math.round(rawMs * 10) / 10, cpuMs: Math.round(cpu * 100) / 100 }); pendingFx = null; }
    for (const h of hooks) h(s);
    requestAnimationFrame(step);
  };
  document.addEventListener('visibilitychange', () => { last = now(); });
  requestAnimationFrame((ts) => { last = ts; requestAnimationFrame(step); });

  const app: S1App = {
    map, props, rig, renderer, scene, uniforms, terrain, propsView, packView, actors, fx, occlusion, release, tapAt, firstFrameMs, fxHitches,
    manifest, mode,
    setFocus(x, z) {
      player.x = player.tx = x; player.z = player.tz = z;
      actors.player.position.set(x, heightAt(x, z), z);
      rig.snapTo(x, actors.player.position.y, z);
      fitShadow();
    },
    ringAt(x, z) { const i = tileIndex(map, x, z); ringTo({ x, z, i, face: 'top', t: 0 }); },
    setPath(fn) { path = fn; pathT0 = tSec; },
    onFrame(fn) { hooks.add(fn); return () => hooks.delete(fn); },
    renderOnce(withShadow) {
      if (withShadow) { renderer.shadowMap.needsUpdate = true; pendingShadowCull = true; }
      cullProps();
      actors.cull(rig.camera);
      renderer.render(scene, rig.camera);
      return { calls: renderer.info.render.calls, tris: renderer.info.render.triangles };
    },
    buckets() {
      const pk = (k: Prop['kind']) => [...propsView.byKind[k], ...(packView?.byKind.get(k) ?? [])];
      return {
        terrain: terrain.chunks,
        'props-static': [...pk('tree'), ...pk('pine'), ...pk('house'), ...pk('fence'), ...pk('rock')],
        'grass+crops': [...pk('grass'), ...pk('crop')],
        'water+sky': [terrain.water],
        'actors+silhouette': [actors.player, ...actors.clones],
        'ambient (jar emitter)': [fx.emitter],
        ring: [actors.ring],
      };
    },
    stats() {
      return {
        chunkBuilds: terrain.builds, lastChunkBuildMs: Math.round(terrain.lastBuildMs * 100) / 100,
        mode, props: props.length, propMeshes: propsView.meshes.length + (packView?.meshes.length ?? 0),
        greyTrisPerKind: propsView.trisPerKind,
        pack: packView ? {
          models: packView.meshes.length, instances: packView.instances, visibleInstances: packView.lastVisible,
          cullMs: Math.round(packView.lastCullMs * 1000) / 1000, culls: packView.culls, loadMs,
          visibleByModel: packView.visibleTris(manifest),
        } : null,
        shadow: { refits, minIntervalMs: Number.isFinite(refitMinMs) ? Math.round(refitMinMs) : null, pad: SHADOW_PAD, refitMoveM: REFIT_MOVE, maxHz: REFIT_HZ },
        actors: actors.kind,
        occlusionMs: Math.round(occlusion.lastMs * 1000) / 1000, fading: occlusion.fadingCount,
        lens: rig.lens, zoomTiles: rig.zoomVisibleTiles, near: rig.camera.near, far: rig.camera.far,
        bootMs: { manifest: tManifest - tBoot, world: tWorld - tManifest, terrain: tTerrain - tWorld, packs: tLoad, compileAsync: tCompile, firstFrame: firstFrameMs },
        releaseMs: release.timeMs, programs: renderer.info.programs?.length ?? -1,
      };
    },
  };
  return app;
}

function farthestFrom(m: TileMap, ox: number, oz: number, regions: number[]): number {
  let d = 0;
  for (let z = 0; z < m.depth; z++) for (let x = 0; x < m.width; x++) {
    if (regions.includes(m.region[tileIndex(m, x, z)]!)) d = Math.max(d, Math.hypot(x + 0.5 - ox, z + 0.5 - oz));
  }
  return d;
}

function addZoomButtons(rig: IsoCameraRig): void {
  const box = document.createElement('div');
  box.style.cssText = 'position:fixed;right:10px;bottom:10px;display:flex;gap:8px;z-index:5';
  for (const [label, step] of [['−', 1], ['+', -1]] as const) {
    const b = document.createElement('button');
    b.textContent = label;
    b.setAttribute('aria-label', step > 0 ? 'Zoom out' : 'Zoom in');
    b.style.cssText = 'width:44px;height:44px;font:20px system-ui;border-radius:10px;border:1px solid #3a2a3f;background:#fff8ec;color:#3a2a3f';
    b.onclick = () => rig.zoomBy(step);
    box.appendChild(b);
  }
  document.body.appendChild(box);
}
