/**
 * S5 farm art lab (docs/reference/s5-art/farm-lab.html): the real island (terrain mesher, pack props, the player
 * character, the top-down camera) with the Artisan's SoilRenderer, CropRenderer and LightingDriver plugged in
 * through the farm render contract, fed with scripted SoilTile/CropTile data instead of the sim. Deterministic
 * stills for capture_s5.py; also usable by hand (?view=field&minute=1260&zoom=0).
 *
 * Query: view=field|lineup|pop|halo  zoom=0..2  minute=360..1560  t=seconds (animation time)  w/h set by the
 *        browser  rm=1 reduced motion  phone=1 (touch zoom set)  labels=0  popt=seconds into the harvest pop.
 */
import {
  Color, DirectionalLight, Fog, HemisphereLight, MeshStandardMaterial, PCFShadowMap, Scene, Vector3, WebGLRenderer,
} from 'three';
import { buildIslandMap, TILLED_LIFT, TileFlag, tileIndex, type TileMap, WATER_Y } from '../../../world/islandMap';
import { placePropsReport } from '../../../world/props';
import { lookupFromManifest } from '../../../data/assetManifest';
import { TerrainView } from '../../terrain';
import { PackPropsView } from '../../packProps';
import { fetchManifest, loadAssetLibrary } from '../../assetLibrary';
import { createWorldUniforms, patchWithRegionTint } from '../../regionTint';
import { applyS1Looks } from '../../seasons';
import { TopDownCameraRig } from '../../topDownRig';
import { CharacterActorsView } from '../../characterActors';
import { TOPDOWN_CAMERA } from '../../../data/camera';
import type { CropTile, FarmRenderContext, SoilTile } from '../../contracts/farm';
import { createSoilRenderer, createCropRenderer } from '../farmRenderers';
import { createLightingDriver } from '../../lighting/farmLighting';
import type { InstancedCropRenderer } from '../cropRenderer';
import type { InstancedSoilRenderer } from '../soilRenderer';
import { CROP_ART, type CropId } from '../cropArt';
import { cropGeometry } from '../cropRenderer';
import { CLOCK_KEYS } from '../../lighting/clockKeys';

const q = new URLSearchParams(location.search);
const num = (k: string, d: number): number => (q.has(k) ? Number(q.get(k)) : d);
const VIEW = q.get('view') ?? 'field';
const RM = q.get('rm') === '1';
const PHONE = q.get('phone') === '1';
const LABELS = q.get('labels') !== '0';

/** The field (content/maps/island-s1.ts slice: F/P glyphs at x 26-37, z 34-41). */
const FIELD = { x0: 26, z0: 34, x1: 37, z1: 41 };

interface Plot { x: number; z: number; crop?: CropId; stage?: number; watered?: boolean; frost?: boolean; paused?: boolean; label?: string }
const STAGES: Record<CropId, string[]> = { turnip: ['seed', 'sprout', 'ripe'], moonbean: ['seed', 'sprout', 'vine', 'ripe'] };

function layout(view: string): Plot[] {
  const P: Plot[] = [];
  if (view === 'lineup' || view === 'pop' || view === 'halo') {
    // Row 1: every Turnip keyframe (data stages + the two keyframes longer stage lists use), then thirsty.
    // Row 2: every Moonbean keyframe, then "can't see the sky". Rows of tilled soil around them.
    for (let x = 26; x <= 37; x++) for (const z of [35, 36, 37, 38, 39]) P.push({ x, z, watered: z === 38 && x > 31 });
    const lab = (x: number, z: number, crop: CropId, kf: number, extra: Partial<Plot> = {}) => {
      const p = P.find((o) => o.x === x && o.z === z)!;
      Object.assign(p, { crop, stage: -1 - kf, ...extra });
    };
    CROP_ART.turnip.keyframes.forEach((n, k) => lab(27 + k, 36, 'turnip', k, { label: n }));
    CROP_ART.moonbean.keyframes.forEach((n, k) => lab(27 + k, 38, 'moonbean', k, { label: n }));
    lab(33, 36, 'turnip', 1, { paused: true, label: 'thirsty' });
    lab(33, 38, 'moonbean', 2, { paused: true, label: 'no sky' });
    return P;
  }
  // field: a lived-in field on Day 3/4 — turnip rows (some ripe, some sprouting, some watered), moonbeans on the
  // frost beds and open soil, a few tiles just tilled, and an L-shaped corner left as grass to show the lip.
  for (let z = FIELD.z0; z <= FIELD.z1; z++) for (let x = FIELD.x0; x <= FIELD.x1; x++) {
    if (x >= 35 && z >= 40) continue; // untilled corner (inner + outer corners)
    if (x === 26 && z === 34) continue;
    const p: Plot = { x, z };
    if (z >= 35 && z <= 37 && x >= 27 && x <= 33) { p.crop = 'turnip'; p.stage = x <= 29 ? 2 : x <= 31 ? 1 : 0; p.watered = x >= 30; }
    if (z === 39 && x >= 27 && x <= 30) { p.crop = 'moonbean'; p.stage = x <= 28 ? 3 : 2; p.frost = x <= 28; }
    if (z === 41 && x >= 28 && x <= 29) { p.crop = 'moonbean'; p.stage = 1; }
    if (z === 37 && x === 32) { p.paused = true; p.watered = false; }
    if (x >= 34 && z <= 38) p.watered = (x + z) % 3 !== 0;
    P.push(p);
  }
  return P;
}

function soilFor(m: TileMap, p: Plot): SoilTile {
  const i = tileIndex(m, p.x, p.z);
  return { i, x: p.x, z: p.z, y: Math.max(0, m.height[i] ?? 0) + TILLED_LIFT, tilled: true, watered: !!p.watered, frost: !!p.frost, covered: false, planted: !!p.crop };
}

function cropFor(m: TileMap, p: Plot): CropTile | null {
  if (!p.crop) return null;
  const i = tileIndex(m, p.x, p.z);
  const names = STAGES[p.crop];
  // stage < 0 = a raw keyframe for the lineup (-1 - kf): pass a 5-stage list so every keyframe shows
  const raw = (p.stage ?? 0) < 0;
  const kf = raw ? -1 - p.stage! : 0;
  const stageCount = raw ? CROP_ART[p.crop].keyframes.length : names.length;
  const stage = raw ? kf : p.stage!;
  const ripe = stage === stageCount - 1;
  return {
    i, x: p.x, z: p.z, y: Math.max(0, m.height[i] ?? 0) + TILLED_LIFT, crop: p.crop, stage, stageCount,
    stageName: raw ? `kf${kf}` : names[stage]!, ripe, paused: !!p.paused, watered: !!p.watered, magical: p.crop === 'moonbean',
  };
}

async function main(): Promise<void> {
  const manifest = await fetchManifest('/');
  const map = buildIslandMap();
  const plots = layout(VIEW);
  for (const p of plots) map.flags[tileIndex(map, p.x, p.z)]! |= TileFlag.Tilled;
  const placed = placePropsReport(map, lookupFromManifest(manifest), 7);
  // keep pack/greybox crops off the field (the CropRenderer draws the crops)
  const fieldTile = (x: number, z: number) => x >= FIELD.x0 - 0.5 && x <= FIELD.x1 + 1.5 && z >= FIELD.z0 - 0.5 && z <= FIELD.z1 + 1.5;
  const props = placed.props.filter((p) => p.asset !== null && !fieldTile(p.x, p.z));

  const renderer = new WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(innerWidth, innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  document.body.appendChild(renderer.domElement);
  const scene = new Scene();
  scene.background = new Color(0xd7e6e4);
  const fog = new Fog(0xd7e6e4, 100, 180);
  scene.fog = fog;
  const uniforms = createWorldUniforms(map);
  applyS1Looks(uniforms);
  const terrain = new TerrainView(map, patchWithRegionTint(new MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 }), uniforms), () => performance.now());
  scene.add(terrain.group, terrain.water);
  const needed = new Set(props.map((p) => p.asset!));
  const lib = await loadAssetLibrary(manifest, uniforms, needed, () => performance.now(), '/');
  const packView = new PackPropsView(props, lib, manifest);
  scene.add(packView.group);
  const hemi = new HemisphereLight(0xe9f1ff, 0x6a6458, 1.25);
  const sun = new DirectionalLight(0xfff0cd, 2.4);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.03;
  sun.shadow.camera.layers.enable(1);
  scene.add(hemi, sun, sun.target);

  const actors = new CharacterActorsView(lib, 0);
  actors.shared.uniforms.uKeyDir.value.set(-0.45, 0.75, 0.55).normalize();
  scene.add(actors.group);
  actors.silhouette.visible = false;
  const focus = VIEW === 'field' ? { x: num('fx', 32.2), z: num('fz', 38.4) } : { x: 31.0, z: 37.6 };
  actors.player.position.set(VIEW === 'field' ? 35.5 : 36.6, Math.max(0, map.height[tileIndex(map, 35, 38)] ?? 0) + TILLED_LIFT, VIEW === 'field' ? 37.6 : 37.5);
  actors.player.rotation.y = VIEW === 'field' ? -Math.PI / 2 : -Math.PI / 2;
  actors.placeClones([]);

  const rig = new TopDownCameraRig({ k: TOPDOWN_CAMERA.k, touch: PHONE, bounds: { minX: 0, minZ: 0, maxX: map.width, maxZ: map.depth }, groundY: WATER_Y, zoomIndex: num('zoom', 0) });
  rig.setViewport(innerWidth, innerHeight);
  rig.setZoomIndex(num('zoom', VIEW === 'field' ? 1 : 0));
  rig.snapTo(focus.x, -TOPDOWN_CAMERA.bodyLift, focus.z);

  const sunDir = new Vector3(-0.4, 1, 0.55).normalize();
  let refit = true;
  const ctx: FarmRenderContext = {
    scene, sun, hemi, fog, background: scene.background as Color, sunDir, requestShadowRefit: () => { refit = true; },
    uniforms, reducedMotion: RM, topDown: true,
  };
  const soil = createSoilRenderer(ctx) as InstancedSoilRenderer;
  const crops = createCropRenderer(ctx) as InstancedCropRenderer;
  const light = createLightingDriver(ctx);
  scene.add(soil.object, crops.object);
  for (const p of plots) {
    soil.setTile(soilFor(map, p));
    const c = cropFor(map, p);
    if (c) crops.setCrop(c);
  }

  const fitShadow = (): void => {
    const f = rig.focus, r = 22, sc = sun.shadow.camera;
    sc.left = -r; sc.right = r; sc.top = r; sc.bottom = -r; sc.near = 1; sc.far = 100; sc.updateProjectionMatrix();
    sun.position.copy(f).addScaledVector(sunDir, 45); sun.target.position.copy(f); sun.target.updateMatrixWorld();
    sun.updateMatrixWorld(); sun.shadow.updateMatrices(sun);
    renderer.shadowMap.needsUpdate = true;
    packView.cull(rig.camera, () => performance.now(), sun.shadow.camera, 4);
  };

  // Labels (lineup): DOM pills under each crop.
  const labels: { el: HTMLElement; x: number; z: number }[] = [];
  if (LABELS && VIEW === 'lineup') {
    for (const p of plots) if (p.label) {
      const el = document.createElement('span');
      el.className = 'pill'; el.textContent = p.label;
      document.body.appendChild(el);
      labels.push({ el, x: p.x, z: p.z });
    }
  }
  const placeLabels = (): void => {
    for (const l of labels) {
      const v = new Vector3(l.x + 0.5, Math.max(0, map.height[tileIndex(map, l.x, l.z)] ?? 0), l.z + 0.92).project(rig.camera);
      l.el.style.left = `${(v.x * 0.5 + 0.5) * innerWidth}px`;
      l.el.style.top = `${(-v.y * 0.5 + 0.5) * innerHeight}px`;
    }
  };

  let minute = num('minute', 780);
  let t = num('t', 0.6);
  const frame = (dt: number): void => {
    light.setClock({ day: 3, minute, timeOfDay: minute % 1440, paused: false });
    light.update(dt);
    soil.update(dt);
    crops.update(dt, t);
    actors.update(t, dt, 0, 0, actors.player.rotation.y);
    actors.frame(t, rig.focus, renderer.domElement.width, renderer.domElement.height);
    if (refit) { fitShadow(); refit = false; }
    packView.cull(rig.camera, () => performance.now(), null, 4);
    renderer.render(scene, rig.camera);
  };
  // settle: a few frames so the halos/rebuilds and the actor idle pose are in place
  for (let k = 0; k < 3; k++) frame(1 / 60);
  // Harvest pop: remove every ripe crop and sample the pop `popt` seconds in.
  if (VIEW === 'pop') {
    const popt = num('popt', 0.2);
    for (const p of plots) if (cropFor(map, p)?.ripe && !p.paused) crops.removeCrop(tileIndex(map, p.x, p.z), 'harvested');
    frame(0);
    if (popt > 0) frame(popt);
  }
  if (q.has('tick')) { t += num('tick', 0); frame(num('tick', 0)); }
  placeLabels();
  const info = renderer.info.render;
  const perStage = (id: CropId) => cropGeometry(id, crops.atlas).tris;
  (window as unknown as { __lab: unknown }).__lab = {
    ready: true,
    stats: {
      draws: info.calls, triangles: info.triangles, soil: soil.stats, crops: crops.stats,
      tris: { turnip: perStage('turnip'), moonbean: perStage('moonbean') },
      submitted: { turnip: cropGeometry('turnip', crops.atlas).submitted, moonbean: cropGeometry('moonbean', crops.atlas).submitted },
      keys: CLOCK_KEYS.map((k) => k.label),
    },
    set(min: number, time: number) { minute = min; t = time; frame(1 / 60); },
  };
  if (q.get('shot') !== '1') {
    let last = performance.now();
    const loop = (now: number): void => { const dt = Math.min(0.1, (now - last) / 1000); last = now; t += dt; frame(dt); requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  }
}

main().catch((e) => { console.error(e); document.body.textContent = String(e); });
