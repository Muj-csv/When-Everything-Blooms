// Island view (ARCHITECTURE §3, §22): island terrain, real pack props (D-037; `?grey=1` = greybox stand-ins),
// camera rig, region tint, occlusion, picking, actors, bench and tap-test hooks, driven by the sim (0.2): input
// sends Commands, the sim steps at a fixed 60 Hz, and this view reads its state (interpolated) and its Events.
// The jar-fx demo and the release tween stay behind the Test menu / `?fx=1` / `?release=1`.
import {
  Color, DirectionalLight, Fog, HemisphereLight, MeshStandardMaterial, type Object3D, PCFShadowMap, Raycaster,
  Scene, Vector2, Vector3, WebGLRenderer,
} from 'three';
import { buildIslandMap, TILLED_LIFT, TileFlag, tileIndex, type TileMap, CHUNK } from '../world/islandMap';
import { createGameState, Sim } from '../core/sim';
import { applySave } from '../save/serialize';
import type { SaveFile } from '../save/schema';
import { spotById, spotDoorTile } from '../systems/spots';
import type { SpotId } from '../../content/maps/island-s1';
import { FarmView } from './farmView';
import type { FarmRenderContext } from './contracts/farm';
import { FixedStep } from '../core/loop';
import { PLAYER_SPAWN } from '../data/movement';
import { walkBounds } from '../world/walk';
import { Controls } from '../input/controls';
import { placePropsReport, type Prop } from '../world/props';
import { type AssetManifest, lookupFromManifest } from '../data/assetManifest';
import { REGION_INDEX } from '../world/regions';
import type { PickResult } from '../world/pick';
import { type CameraRig, defaultCameraConfig, IsoCameraRig } from './cameraRig';
import { TopDownCameraRig } from './topDownRig';
import { TOPDOWN_CAMERA } from '../data/camera';
import { WATER_Y } from '../world/islandMap';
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
import { clientToNdc, pickNdc, pickOblique } from './picking';
import { makeTargetRing } from './actors';
import type { Flags } from './flags';
import type { FrameSample } from '../debug/bench';
import type { GameEvent } from '../core/commands';

/** Default zoom steps (index into the phone/desktop ZOOM_STEPS); portrait phones start one step closer. */
const DEFAULT_ZOOM_INDEX = 1;
const PORTRAIT_ZOOM_INDEX = 0;

const now = (): number => performance.now();
/** Direction toward the sun. Top-down (D-041): from the upper front-left, so south-facing fronts are lit and
 * shadows fall back (north-east), mostly behind their casters. The iso rig keeps its S1 sun. */
const SUN_TOPDOWN = new Vector3(-0.4, 1, 0.55).normalize();
const SUN_ISO = new Vector3(-0.45, 1, 0.35).normalize();
/** Character key light for the top-down view (the kit's grade lights from the west for the iso camera). */
const KEY_TOPDOWN: [number, number, number] = [-0.45, 0.75, 0.55];
const SKY = 0xd7e6e4;

export interface S1App {
  map: TileMap; props: Prop[]; rig: CameraRig; renderer: WebGLRenderer; scene: Scene;
  uniforms: WorldUniforms; terrain: TerrainView; propsView: PropsView; packView: PackPropsView | null; actors: ActorLayer; fx: FxLayer;
  manifest: AssetManifest; mode: 'packs' | 'grey';
  occlusion: Occlusion; release: ReleaseTween; sim: Sim; controls: Controls; farm: FarmView;
  /** Sim Events, after the view has handled them (ui, saving). */
  onSimEvent(fn: (ev: GameEvent) => void): () => void;
  /** Put a validated save into the running game (import): world bits, crops, player, clock; view resynced. */
  loadSave(save: SaveFile): void;
  /** The tile a tap on a spot's building targets (its door). */
  doorTile(id: SpotId): number;
  tapAt(clientX: number, clientY: number): PickResult | null;
  setFocus(x: number, z: number): void;
  /** Hide/show the player (screen measurements diff a frame with and without it). */
  setPlayerVisible(v: boolean): void;
  /** Client (CSS px) position of a tile's top centre: scripted taps. */
  tileToScreen(x: number, z: number): { x: number; y: number };
  ringAt(x: number, z: number): void;
  setPath(fn: ((t: number) => { x: number; z: number }) | null): void;
  onFrame(fn: (s: FrameSample) => void): () => void;
  renderOnce(withShadow: boolean): { calls: number; tris: number };
  buckets(): Record<string, Object3D[]>;
  stats(): Record<string, unknown>;
  firstFrameMs: number;
  fxHitches: { kind: string; frameMs: number; cpuMs: number }[];
}

export interface S1Options {
  /** Accept `dbg` Commands (dev/test builds). */
  dev?: boolean;
  /** A validated save to resume (applied before the first frame). */
  save?: SaveFile | null;
  /** `?art=placeholder`: the placeholder farm renderers instead of the Artisan's. */
  artPlaceholder?: boolean;
}

export async function createS1App(flags: Flags, touch: boolean, opts: S1Options = {}): Promise<S1App> {
  const tBoot = now();
  const manifest = await fetchManifest();
  const tManifest = now();
  const map = buildIslandMap();
  const lookup = lookupFromManifest(manifest);
  const placed = placePropsReport(map, lookup, 7);
  const props = placed.props;
  if (placed.unknownIds.length || placed.skippedPlaced.length) console.warn('[isla] placement:', placed);
  // The sim owns the player and every tile change from here on (ADR-002).
  const sim = new Sim(createGameState(map, props, lookup, flags.focus ? { x: flags.focus.x + 0.5, z: flags.focus.z + 0.5 } : PLAYER_SPAWN), { dev: opts.dev ?? false });
  if (opts.save) { applySave(sim.state, opts.save); sim.resetTransient(); }
  const stepper = new FixedStep();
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

  const topDown = flags.cam !== 'iso';
  // The sun direction is shared with the lighting driver (contracts/farm.ts: it may change it, then ask for a refit).
  const SUN = (topDown ? SUN_TOPDOWN : SUN_ISO).clone();
  const k = flags.k ?? TOPDOWN_CAMERA.k;
  // Characters (D-038) by default; capsules in the greybox fallback. NPCs without an authored yaw face the camera.
  const actors: ActorLayer = mode === 'grey' ? new ActorsView() : new CharacterActorsView(lib, topDown ? 0 : Math.PI / 4);
  if (topDown && actors instanceof CharacterActorsView) actors.shared.uniforms.uKeyDir.value.set(...KEY_TOPDOWN).normalize();
  scene.add(actors.group, actors.ring);
  const extent = (p: Prop): { w: number; h: number } => {
    const info = p.asset ? manifest.models[p.asset] : undefined;
    if (info) {
      const [sx, sy, sz] = info.size;
      const q = Math.round(p.yaw / (Math.PI / 2)) % 2 !== 0;
      return { w: (q ? sz : sx) * p.scale, h: sy * p.scale };
    }
    return GREY_EXTENT[p.kind];
  };
  const occlusion = new Occlusion(map, props, packView ? [packView, greyFadeSink(propsView)] : [greyFadeSink(propsView)], now,
    topDown ? { k, extent } : null);
  occlusion.enabled = flags.occ === 'both';
  actors.silhouette.visible = flags.occ !== 'off';
  const fx = new FxLayer(map, uniforms, now);
  scene.add(fx.emitter);
  const release = new ReleaseTween(uniforms, 52.5, 26.5, farthestFrom(map, 52.5, 26.5, [REGION_INDEX.winter, REGION_INDEX.winterPocket]));

  // Camera. Top-down (D-041, default): clamped to the map rectangle, so the view never shows past the sea plane.
  // Iso (`?cam=iso`, comparison only): the walkable land pulled in 1.5 tiles, FOV/pitch flags apply.
  let rig: CameraRig;
  let topRig: TopDownCameraRig | null = null;
  if (topDown) {
    topRig = new TopDownCameraRig({ k, touch, bounds: { minX: 0, minZ: 0, maxX: map.width, maxZ: map.depth }, groundY: WATER_Y, zoomIndex: TOPDOWN_CAMERA.defaultZoomIndex });
    rig = topRig;
  } else {
    const wb = walkBounds(map, sim.state.walk);
    const iso = new IsoCameraRig(defaultCameraConfig(touch, { minX: wb.minX + 1.5, minZ: wb.minZ + 1.5, maxX: wb.maxX - 1.5, maxZ: wb.maxZ - 1.5 }));
    iso.cfg.fovDeg = flags.fov; iso.cfg.pitchDeg = flags.pitch;
    rig = iso;
  }
  // Default zoom step. Top-down: the zoom sets already differ per orientation (data/camera.ts), so index 1
  // everywhere. Iso: portrait starts one step closer (S3: the player must be >= 28 CSS px tall on phones).
  let userZoomed = flags.zoom !== null;
  const defaultZoom = (): void => {
    if (userZoomed) return;
    if (topDown) { rig.setZoomIndex(TOPDOWN_CAMERA.defaultZoomIndex); return; }
    rig.setZoomIndex(touch && window.innerHeight > window.innerWidth ? PORTRAIT_ZOOM_INDEX : DEFAULT_ZOOM_INDEX);
  };
  if (flags.zoom !== null) rig.setZoomIndex(Math.round(flags.zoom)); else defaultZoom();
  rig.setViewport(window.innerWidth, window.innerHeight);

  // Player (displayed position = the sim's, interpolated between steps) + NPCs.
  const P = sim.state.player;
  const player = { x: P.x, z: P.z, y: 0 };
  const heightAt = (x: number, z: number): number => {
    const ix = Math.floor(x), iz = Math.floor(z);
    if (ix < 0 || iz < 0 || ix >= map.width || iz >= map.depth) return 0;
    const i = tileIndex(map, ix, iz);
    return Math.max(0, map.height[i] ?? 0) + ((map.flags[i]! & TileFlag.Tilled) ? TILLED_LIFT : 0);
  };
  actors.placeClones(NPC_SPOTS.map((n) => ({ id: n.id, x: n.x, y: heightAt(n.x, n.z), z: n.z, yaw: n.yawDeg === undefined ? undefined : (n.yawDeg * Math.PI) / 180 })));
  player.y = heightAt(player.x, player.z);
  actors.player.position.set(player.x, player.y, player.z);
  actors.player.rotation.y = P.facing;
  rig.snapTo(player.x, player.y, player.z);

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
    lastZoom = rig.zoomIndex;
    const tNow = now();
    if (refits > 0) refitMinMs = Math.min(refitMinMs, tNow - lastRefitAt);
    lastRefitAt = tNow;
    refits++;
  };
  // Occluder dither is limited to a soft screen-space circle around the player (≈1.75 tiles) and to fragments
  // nearer the camera than the player (regionTint FRAG_DITHER reads uIslaPlayer).
  const DITHER_RADIUS_M = topDown ? 2.25 : 1.75;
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

  // Farm render glue (contracts/farm.ts): the Artisan's soil/crop/lighting implementations if present, else
  // placeholders (`?art=placeholder` forces them).
  let refitRequested = false;
  const farmCtx: FarmRenderContext = {
    scene, sun, hemi, fog: scene.fog as Fog, background: scene.background as Color, sunDir: SUN,
    requestShadowRefit: () => { refitRequested = true; },
    uniforms, reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches, topDown,
  };
  const farm = new FarmView(farmCtx, sim, opts.artPlaceholder ?? false);
  console.log(`[isla] farm renderers: soil ${farm.impl.soil}, crops ${farm.impl.crops}, lighting ${farm.impl.lighting}`);

  // Input → Commands (src/input). Picking stays the grid pick (S1: 0 mis-picks); the target ring marks where the
  // player is going or what it will act on, the hover ring highlights an actionable tile before commit.
  const tapAt = (clientX: number, clientY: number): PickResult | null => {
    const n = clientToNdc(renderer.domElement, clientX, clientY);
    return topRig ? pickOblique(map, topRig.view, n.x, n.y) : pickNdc(map, rig.camera, n.x, n.y);
  };
  const ringTile = (ring: { position: Vector3; visible: boolean }, i: number): void => {
    const top = map.height[i]! < 0 ? -0.15 : map.height[i]! + ((map.flags[i]! & TileFlag.Tilled) ? TILLED_LIFT : 0);
    ring.position.set((i % map.width) + 0.5, top + 0.03, Math.floor(i / map.width) + 0.5);
    ring.visible = true;
  };
  const ringTo = (p: PickResult): void => ringTile(actors.ring, p.i);
  const hoverRing = makeTargetRing(0.55);
  hoverRing.name = 'hover-ring';
  scene.add(hoverRing);
  const groundAt = new Vector3();
  let ringShake = -1, ringIdle = 0;
  const controls = new Controls({
    el: renderer.domElement,
    pick: (cx, cy) => tapAt(cx, cy)?.i ?? null,
    ground: (cx, cy) => {
      const p = tapAt(cx, cy);
      if (!p) return null;
      // The point on that tile's top plane under the pointer (drag-follow aims at it).
      const n = clientToNdc(renderer.domElement, cx, cy);
      if (topRig) return topRig.groundAt(n.x, n.y, Math.max(0, map.height[p.i] ?? 0));
      ray.setFromCamera(nd.set(n.x, n.y), rig.camera);
      const top = Math.max(0, map.height[p.i] ?? 0), d = ray.ray.direction, o = ray.ray.origin;
      if (d.y > -1e-4) return { x: p.x + 0.5, z: p.z + 0.5 };
      groundAt.copy(o).addScaledVector(d, (o.y - top) / -d.y);
      return { x: groundAt.x, z: groundAt.z };
    },
    canAct: (i) => sim.verbAt(i) !== null,
    player: () => P,
    idle: () => sim.idle,
    autoTarget: () => sim.autoTarget(),
    send: (cmd) => {
      sim.dispatch(cmd);
      if (cmd.t === 'act' || cmd.t === 'moveTo') { ringTile(actors.ring, cmd.tile.i); ringShake = -1; ringIdle = 0; }
    },
    zoomBy: (step) => { userZoomed = true; rig.zoomBy(step); },
    highlight: (i) => { if (i === null) hoverRing.visible = false; else ringTile(hoverRing, i); },
    holdCamera: (on) => { rig.hold = on; },
    yawDeg: rig.yawDeg,
  });
  if (!flags.nohud) addZoomButtons((step) => { userZoomed = true; rig.zoomBy(step); });

  window.addEventListener('resize', () => {
    defaultZoom();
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

  // Sim Events → view. tileChanged rebuilds one terrain chunk; actionStarted plays the clip (the sim already
  // decided when the tile changes); a partial path shakes the target ring (GAME_DESIGN §14).
  let ringBase = 0;
  // The terrain mesh only shows tilled furrows, so only a change of the Tilled bit rebuilds its chunk.
  const tilledShown = new Uint8Array(map.flags.length);
  for (let i = 0; i < tilledShown.length; i++) tilledShown[i] = map.flags[i]! & TileFlag.Tilled;
  const simListeners = new Set<(ev: GameEvent) => void>();
  const onEvent = (ev: GameEvent): void => {
    farm.onEvent(ev);
    switch (ev.e) {
      case 'tileChanged': {
        const t = map.flags[ev.tile.i]! & TileFlag.Tilled;
        if (t !== tilledShown[ev.tile.i]) {
          tilledShown[ev.tile.i] = t;
          const x = ev.tile.i % map.width, z = Math.floor(ev.tile.i / map.width);
          terrain.rebuild(Math.floor(x / CHUNK), Math.floor(z / CHUNK), now);
        }
        if (hoverRing.visible) hoverRing.visible = sim.verbAt(ev.tile.i) !== null;
        break;
      }
      case 'dayStarted': {
        // Woke at the cottage: snap the view there (a teleport, not a walk).
        player.x = P.x; player.z = P.z; player.y = heightAt(P.x, P.z);
        rig.snapTo(player.x, player.y, player.z);
        refitRequested = true;
        break;
      }
      case 'actionStarted': if (ev.verb !== 'visit') actors.playAction('till'); ringTile(actors.ring, ev.tile.i); ringIdle = 0; break;
      case 'pathPlanned': if (ev.partial) { ringTile(actors.ring, ev.goal.i); ringBase = actors.ring.position.x; ringShake = 0; } break;
      case 'commandRejected': break;
    }
    for (const fn of simListeners) fn(ev);
  };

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
    // Sim: input → Commands, whole 1/60 s steps, then this frame's Events (ARCHITECTURE §3 frame order).
    let vx = 0, vz = 0, facing = P.facing;
    if (path) {
      // Bench camera path: drives the view directly (no sim), as in S1.
      const p = path(tSec - pathT0);
      vx = dt > 0 ? (p.x - player.x) / dt : 0; vz = dt > 0 ? (p.z - player.z) / dt : 0;
      if (Math.hypot(vx, vz) > 0.1) facing = Math.atan2(vx, vz);
      player.x = p.x; player.z = p.z;
    } else {
      controls.tick(ts);
      const n = stepper.advance(rawMs);
      for (let k = 0; k < n; k++) sim.step();
      for (const ev of sim.drainEvents()) onEvent(ev);
      const a = stepper.alpha;
      player.x = P.px + (P.x - P.px) * a; player.z = P.pz + (P.z - P.pz) * a;
      vx = (P.x - P.px) * 60; vz = (P.z - P.pz) * 60;
      // The target ring stays until the player has arrived and is idle, then fades out with the next action.
      if (actors.ring.visible && sim.idle) { ringIdle += dt; if (ringIdle > 0.35) actors.ring.visible = false; } else ringIdle = 0;
      if (ringShake >= 0) {
        ringShake += dt;
        actors.ring.position.x = ringBase + Math.sin(ringShake * 40) * 0.08 * Math.max(0, 1 - ringShake / 0.4);
        if (ringShake > 0.4) { actors.ring.position.x = ringBase; ringShake = -1; }
      }
    }
    // Height: ease onto steps instead of popping a whole metre.
    const hy = heightAt(player.x, player.z);
    player.y = Math.abs(hy - player.y) > 1.5 ? hy : player.y + (hy - player.y) * (1 - Math.exp(-dt * 18));
    actors.player.position.set(player.x, player.y, player.z);
    rig.update(dt, player.x, player.y, player.z);
    occlusion.update(dt, player.x, player.z);
    actors.cull(rig.camera);
    actors.update(tSec, dt, vx, vz, facing);
    actors.frame(tSec, rig.focus, renderer.domElement.width, renderer.domElement.height);
    updateDitherCircle();
    // Jar fx demo (Test menu / ?fx=1 only): start at 3 s, expire at 13 s, every 20 s.
    if (flags.fx) {
      fxCycle.t += dt;
      if (fxCycle.phase === 0 && fxCycle.t >= 3) { fx.start(31, 38, 2); fxCycle.phase = 1; pendingFx = 'start'; }
      else if (fxCycle.phase === 1 && fxCycle.t >= 13) { fx.expire(); fxCycle.phase = 2; pendingFx = 'expire'; }
      else if (fxCycle.t >= 20) { fxCycle.t = 0; fxCycle.phase = 0; }
    }
    fx.update(dt);
    farm.update(dt, tSec);
    if (releaseAt >= 0 && tSec >= releaseAt) { release.start(); releaseAt = -1; }
    release.update(dtMs);
    if ((refitRequested || rig.movedSinceRefit > REFIT_MOVE || rig.zoomIndex !== lastZoom) && now() - lastRefitAt >= 1000 / REFIT_HZ) { refitRequested = false; fitShadow(); }
    cullProps();
    const fog = scene.fog as Fog;
    if (topDown) { fog.near = rig.focusDepth + 40; fog.far = rig.focusDepth + 120; } // top-down: no depth haze on screen
    else { fog.near = rig.focusDepth + 6; fog.far = rig.focusDepth + 70; }
    renderer.render(scene, rig.camera);
    const cpu = now() - t0;
    const s: FrameSample = { t: ts, dt: rawMs, cpu, occ: occlusion.lastMs, calls: renderer.info.render.calls, tris: renderer.info.render.triangles };
    if (pendingFx) { fxHitches.push({ kind: pendingFx, frameMs: Math.round(rawMs * 10) / 10, cpuMs: Math.round(cpu * 100) / 100 }); pendingFx = null; }
    for (const h of hooks) h(s);
    requestAnimationFrame(step);
  };
  // A hidden tab holds the game clock (GAME_DESIGN §3); on return the frame backlog is dropped, never replayed.
  document.addEventListener('visibilitychange', () => {
    last = now(); stepper.reset();
    sim.dispatch({ t: 'clockHold', on: document.visibilityState === 'hidden', reason: 'hidden' });
  });
  requestAnimationFrame((ts) => { last = ts; requestAnimationFrame(step); });

  const app: S1App = {
    map, props, rig, renderer, scene, uniforms, terrain, propsView, packView, actors, fx, occlusion, release, tapAt, firstFrameMs, fxHitches,
    manifest, mode, sim, controls, farm,
    onSimEvent(fn) { simListeners.add(fn); return () => simListeners.delete(fn); },
    loadSave(save) {
      applySave(sim.state, save);
      sim.resetTransient();
      for (let i = 0; i < tilledShown.length; i++) tilledShown[i] = map.flags[i]! & TileFlag.Tilled;
      for (let cz = 0; cz < Math.ceil(map.depth / CHUNK); cz++) for (let cx = 0; cx < Math.ceil(map.width / CHUNK); cx++) terrain.rebuild(cx, cz, now);
      farm.resyncAll();
      player.x = P.x; player.z = P.z; player.y = heightAt(P.x, P.z);
      actors.player.position.set(player.x, player.y, player.z);
      rig.snapTo(player.x, player.y, player.z);
      fitShadow();
    },
    doorTile(id) { return spotDoorTile(map, spotById(id)); },
    setFocus(x, z) {
      sim.teleport(x, z);
      player.x = x; player.z = z; player.y = heightAt(x, z);
      actors.player.position.set(x, player.y, z);
      rig.snapTo(x, player.y, z);
      fitShadow();
    },
    setPlayerVisible(v) { actors.player.visible = v; },
    tileToScreen(x, z) {
      const i = tileIndex(map, x, z);
      const v = new Vector3(x + 0.5, Math.max(0, map.height[i] ?? 0), z + 0.5).project(rig.camera);
      const r = renderer.domElement.getBoundingClientRect();
      return { x: r.left + (v.x * 0.5 + 0.5) * r.width, y: r.top + (-v.y * 0.5 + 0.5) * r.height };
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
        ring: [actors.ring, hoverRing],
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
        camera: rig.describe(), zoomTiles: rig.zoomVisibleTiles, near: rig.camera.near, far: rig.camera.far,
        bootMs: { manifest: tManifest - tBoot, world: tWorld - tManifest, terrain: tTerrain - tWorld, packs: tLoad, compileAsync: tCompile, firstFrame: firstFrameMs },
        releaseMs: release.timeMs, programs: renderer.info.programs?.length ?? -1,
      };
    },
  };
  return app;
}

/** Greybox stand-in extents (width, height in metres) for the top-down cover test. */
const GREY_EXTENT: Record<Prop['kind'], { w: number; h: number }> = {
  tree: { w: 2.2, h: 4 }, pine: { w: 1.6, h: 5 }, house: { w: 3, h: 4 }, fence: { w: 1, h: 1 }, rock: { w: 1, h: 0.8 }, grass: { w: 0.5, h: 0.3 }, crop: { w: 0.5, h: 0.4 },
};

function farthestFrom(m: TileMap, ox: number, oz: number, regions: number[]): number {
  let d = 0;
  for (let z = 0; z < m.depth; z++) for (let x = 0; x < m.width; x++) {
    if (regions.includes(m.region[tileIndex(m, x, z)]!)) d = Math.max(d, Math.hypot(x + 0.5 - ox, z + 0.5 - oz));
  }
  return d;
}

function addZoomButtons(zoomBy: (step: number) => void): void {
  const box = document.createElement('div');
  box.style.cssText = 'position:fixed;right:10px;bottom:10px;display:flex;gap:8px;z-index:5';
  for (const [label, step] of [['−', 1], ['+', -1]] as const) {
    const b = document.createElement('button');
    b.textContent = label;
    b.setAttribute('aria-label', step > 0 ? 'Zoom out' : 'Zoom in');
    b.style.cssText = 'width:44px;height:44px;font:20px system-ui;border-radius:10px;border:1px solid #3a2a3f;background:#fff8ec;color:#3a2a3f';
    b.onclick = () => zoomBy(step);
    box.appendChild(b);
  }
  document.body.appendChild(box);
}
