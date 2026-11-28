/**
 * S2 character lab (character.html). Lineup, expression/posture/action sheets and a two-character
 * Moment on a small diorama, through the game camera (perspective, FOV 22°, pitch 40°, yaw 45°).
 * URL params drive everything so the headless capture script can take stills:
 *   ?view=lineup|expressions|postures|actions|moment|swing|letgo|turn &zoom=9|12|16 &anim= &eyes= &posture= &tilt=
 *   &grade=hubDay|springHeld &t=<seconds: freeze all clips at t> &shot=1 (hide panel) &labels=0|1
 *   &ink=0|1 (v2 ink hull) &twos=0|1 (poses on twos) &who=<character id for swing/letgo/turn strips>
 */
import {
  Box3, CanvasTexture, Group, Mesh, type MeshStandardMaterial, type Object3D, PerspectiveCamera, Scene, SRGBColorSpace, Timer,
  Vector2, Vector3, WebGLRenderer,
} from 'three';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import {
  ANIM, ChibiActor, CHARACTERS, CLIP_NAMES, type ClipName, EYES, type EyeState, faceTriangleShare, hiddenEyeTriangles,
  LETGO_TICKS, letGoReleaseMs, LINEUP, POSE_KEYS, POSTURE_NAMES, type Posture, SECONDARY, SWING_TICKS, swingImpactMs, walkCycleHz,
} from './render/character';
import { contrast, rgbToHex } from './render/materials/ramps';
import { paintStatic, rbox } from './render/character/geo';
import {
  buildBees, buildBlobs, buildDiorama, buildHive, buildSea, Rain, setBlob, updateBees,
} from './render/character/lab/diorama';
import {
  applyGrade, createIslaMaterial, createIslaShared, createRampAtlas, GRADES, type IslaGrade, updateIslaFrame,
} from './render/materials/IslaMaterial';

type View = 'gait' | 'read' | 'lineup' | 'expressions' | 'postures' | 'actions' | 'moment' | 'swing' | 'letgo' | 'turn';
const VIEWS: View[] = ['gait', 'read', 'lineup', 'expressions', 'postures', 'actions', 'moment', 'swing', 'letgo', 'turn'];
const ZOOMS = [9, 12, 16];
const PITCH = (40 * Math.PI) / 180;
const YAW = (45 * Math.PI) / 180;
const FOV = 22;

const q = new URLSearchParams(location.search);
const pick = <T extends string>(k: string, all: readonly T[], d: T): T => (all.includes(q.get(k) as T) ? (q.get(k) as T) : d);
const state = {
  view: pick('view', VIEWS, 'lineup'),
  zoom: Number(q.get('zoom') ?? 12),
  anim: pick('anim', CLIP_NAMES, 'idle'),
  eyes: pick('eyes', EYES, 'open'),
  posture: pick('posture', POSTURE_NAMES, 'neutral'),
  tilt: Number(q.get('tilt') ?? 0),
  grade: pick('grade', ['hubDay', 'springHeld'] as const, 'hubDay'),
  freezeT: q.has('t') ? Number(q.get('t')) : null,
  shot: q.get('shot') === '1',
  labels: q.get('labels') !== '0',
  /** Moment staging: a = ART_DIRECTION spec (Pell slumps), b = Pell looks up into the rain. */
  moment: pick('moment', ['a', 'b'] as const, 'b'),
  ink: q.get('ink') !== '0',
  twos: q.get('twos') !== '0',
  /** Light halo hull on the player (def.halo). halo=0 shows the v2 look. */
  halo: q.get('halo') !== '0',
  /** read view: noactor=1 renders the ground tiles alone (for diffing in tools). */
  noactor: q.get('noactor') === '1',
  /** gait view: ground speed in m/s (tiles/s). */
  speed: Number(q.get('speed') ?? 3.5),
  who: (q.get('who') && CHARACTERS[q.get('who')!]) ? q.get('who')! : 'player',
};

// ── renderer, camera, shared material ──
const renderer = new WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.outputColorSpace = SRGBColorSpace;
renderer.info.autoReset = false;
document.body.appendChild(renderer.domElement);
const camera = new PerspectiveCamera(FOV, 16 / 9, 1, 100);
const scene = new Scene();
const shared = createIslaShared(GRADES.hubDay);
const atlas = createRampAtlas(shared);
const actorMats = {
  atlas,
  body: createIslaMaterial({ shared, ramps: atlas, variant: 'actor', rim: true, grain: false }),
  ink: state.ink ? createIslaMaterial({ shared, ramps: atlas, ink: true, variant: 'actor-ink', haze: false }) : null,
};
const setMat = createIslaMaterial({ shared, vertexColors: true, variant: 'diorama', rim: false, grain: true });
const blobMat = createIslaMaterial({ shared, blob: true, variant: 'blob', color: '#b8b8cc', opacity: 0.72 });

const R = new Vector3(Math.cos(YAW), 0, -Math.sin(YAW)); // screen right on the ground
const D = new Vector3(-Math.sin(YAW), 0, -Math.cos(YAW)); // into the screen on the ground
const facingCamera = YAW;
const target = new Vector3(0, 0.55, 0);

function frameCamera(): void {
  const w = innerWidth;
  const h = innerHeight;
  camera.aspect = w / h;
  const t = Math.tan((FOV * Math.PI) / 360);
  // zoom = visible tiles on the short screen axis, measured on the ground plane
  const dist = w >= h ? (state.zoom * Math.sin(PITCH)) / (2 * t) : state.zoom / (2 * t * camera.aspect);
  camera.fov = FOV;
  camera.position.set(
    target.x + dist * Math.cos(PITCH) * Math.sin(YAW),
    target.y + dist * Math.sin(PITCH),
    target.z + dist * Math.cos(PITCH) * Math.cos(YAW),
  );
  camera.near = Math.max(0.5, dist - 14);
  camera.far = dist + 70;
  camera.lookAt(target);
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
  const b = renderer.getDrawingBufferSize(new Vector2());
  shared.uniforms.uResolution.value.set(b.x, b.y);
  shared.uniforms.uInkPx.value = 1.5 * renderer.getPixelRatio();
}

function skyTexture(g: IslaGrade): CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 4;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const grd = ctx.createLinearGradient(0, 0, 0, 256);
  grd.addColorStop(0, g.sky[0]);
  grd.addColorStop(0.62, g.sky[1]);
  grd.addColorStop(1, g.fogColor);
  ctx.fillStyle = grd;
  ctx.fillRect(0, 0, 4, 256);
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

// ── set ──
const springSet = state.view === 'moment' || state.grade === 'springHeld';
const diorama = buildDiorama(setMat, 8, { spring: springSet, clearBand: state.view !== 'moment' });
scene.add(diorama, buildSea(setMat, 8));
const blobs = buildBlobs(blobMat, 16);
scene.add(blobs);
const stage = new Group();
scene.add(stage);
let rain: Rain | null = null;
let bees: ReturnType<typeof buildBees> | null = null;
const hiveAt = new Vector3();

// ── actors ──
interface Placed { actor: ChibiActor; label: string; t?: number }
let placed: Placed[] = [];
const labelLayer = document.createElement('div');
labelLayer.className = 'labels';
document.body.appendChild(labelLayer);

function addActor(id: string, pos: Vector3, label: string, yaw = facingCamera, seed = placed.length): ChibiActor {
  const base = CHARACTERS[id]!;
  const a = new ChibiActor(state.halo ? base : { ...base, halo: false }, actorMats, seed);
  if (!state.twos) a.poseHz = 0;
  a.root.position.copy(pos).setY(0);
  a.root.rotation.y = yaw;
  stage.add(a.root);
  placed.push({ actor: a, label });
  return a;
}

const yawToward = (dir: Vector3) => Math.atan2(dir.x, dir.z);

/** The pose times the on-twos sampler shows for an action (grid from the start, snapped to keys). */
function twosTimes(clip: ClipName, total: number, max: number): number[] {
  const keys = (POSE_KEYS[clip] ?? []).map((k) => k / 1000);
  const out = [0];
  let shown = 0;
  while (shown < total - 1e-6 && out.length < max) {
    let next = shown + 1 / ANIM.poseHz;
    for (const k of keys) if (k > shown + 1e-6 && k < next + 0.5 / ANIM.poseHz) { next = k; break; }
    shown = Math.min(next, total);
    out.push(shown);
  }
  return out;
}
function keyName(clip: ClipName, t: number): string {
  const ms = Math.round(t * 1000);
  const keys = POSE_KEYS[clip] ?? [];
  const names = clip === 'swing' ? [' wind-up', ' IMPACT', ' overshoot', ' settled'] : [' gathered', ' RELEASE', ' open', ' settled'];
  const i = keys.findIndex((k) => Math.abs(k - ms) < 1);
  return i >= 0 ? names[i]! : '';
}

function buildView(): void {
  for (const p of placed) stage.remove(p.actor.root);
  placed = [];
  if (rain) scene.remove(rain.mesh);
  if (bees) scene.remove(bees);
  rain = null;
  bees = null;
  stage.clear();
  const grade = state.view === 'moment' ? GRADES.springHeld : GRADES[state.grade];
  applyGrade(shared, grade);
  scene.background = skyTexture(grade);
  target.set(0, 0.55, 0);

  const row = (ids: string[], spacing: number, depth: number, labels: string[]) =>
    ids.map((id, i) => addActor(id, R.clone().multiplyScalar((i - (ids.length - 1) / 2) * spacing).addScaledVector(D, depth), labels[i] ?? ''));

  switch (state.view) {
    case 'gait': {
      // One stride cycle in 3/4 profile at state.speed m/s, six poses per cycle (the poses the on-twos walk shows).
      const side = yawToward(new Vector3(Math.sin(YAW), 0, Math.cos(YAW)).addScaledVector(R, 1.5).normalize());
      const n = 6;
      const actors = row(Array(n).fill('player'), 0.9, 0, Array.from({ length: n }, (_, i) => `${i * 60}°`));
      actors.forEach((a, i) => {
        a.root.rotation.y = side;
        a.play('walk', 0);
        a.setSpeed(state.speed);
        placed[placed.length - n + i]!.t = (i / n) * (ANIM.walk.durationMs / 1000);
      });
      lab.stats.gait = gaitSlip();
      break;
    }
    case 'read': {
      // Player readability: the player on each ground it must stand out from (hub grass, tilled soil, snow, red roof, grey stone).
      const grounds: [string, string][] = [['grass', '#7fae5c'], ['tilled soil', '#7a5236'], ['snow', '#eef1f4'], ['red roof', '#c4553a'], ['grey stone', '#8e9aa0']];
      grounds.forEach(([, hex], i) => {
        const tile = new Mesh(paintStatic(rbox(2.5, 0.02, 4.4, 0.01, { pos: [0, 0.011, 0] }), hex, 0), setMat);
        tile.position.copy(R).multiplyScalar((i - 2) * 2.6);
        tile.rotation.y = YAW; // screen-aligned strips
        stage.add(tile);
      });
      if (!state.noactor) {
        const actors = row(Array(grounds.length).fill('player'), 2.6, 0, grounds.map((g) => g[0]));
        for (const a of actors) {
          a.play(state.anim, 0);
          a.root.position.y = 0.02;
        }
      }
      break;
    }
    case 'lineup': {
      const actors = row([...LINEUP], 1.3, 0, LINEUP.map((id) => CHARACTERS[id]!.name));
      for (const a of actors) {
        a.play(state.anim, 0);
        a.setEyes(state.eyes);
        a.setPosture(state.posture);
        a.setTilt(state.tilt);
      }
      break;
    }
    case 'expressions': {
      for (const [d, id] of [[1.5, 'pell'], [0, 'player']] as const) {
        const actors = row(Array(EYES.length).fill(id), 0.95, d, d === 0 ? [...EYES] : []);
        actors.forEach((a, i) => a.setEyes(EYES[i] as EyeState));
      }
      target.addScaledVector(D, 0.75);
      break;
    }
    case 'postures': {
      const cols: [Posture, number, string][] = [['neutral', 0, 'neutral'], ['slumped', 0, 'slumped'], ['lifted', 0, 'lifted'], ['leanIn', 0, 'lean-in'], ['neutral', -12, 'tilt −12°'], ['neutral', 12, 'tilt +12°']];
      for (const [d, id] of [[1.5, 'wyn'], [0, 'player']] as const) {
        const actors = row(Array(cols.length).fill(id), 0.95, d, d === 0 ? cols.map((c) => c[2]) : []);
        actors.forEach((a, i) => {
          const c = cols[i]!;
          a.setPosture(c[0]);
          a.setTilt(c[1]);
          if (c[0] === 'slumped') a.setEyes('closed');
          if (c[0] === 'lifted') a.setEyes('happy');
        });
      }
      target.addScaledVector(D, 0.75);
      break;
    }
    case 'actions': {
      const imp = swingImpactMs / 1000;
      const rel = letGoReleaseMs / 1000;
      const cols: [ClipName, number, string][] = [
        ['idle', 0.6, 'idle'], ['walk', 0.125, 'walk (contact)'], ['swing', ANIM.swing.anticipationMs / 1000, 'wind-up'],
        ['swing', imp, `impact t${SWING_TICKS.impactTick}`], ['swing', imp + ANIM.swing.overshootMs / 1000, 'overshoot'],
        ['letGo', 0.7, 'let go: hold'], ['letGo', rel + ANIM.letGo.releaseMs / 1000, `release t${LETGO_TICKS.impactTick}`],
      ];
      for (const [d, id] of [[1.5, 'oswin'], [0, 'player']] as const) {
        const actors = row(Array(cols.length).fill(id), 1.0, d, d === 0 ? cols.map((c) => c[2]) : []);
        const side = yawToward(new Vector3(Math.sin(YAW), 0, Math.cos(YAW)).addScaledVector(R, 1.5).normalize());
        actors.forEach((a, i) => {
          a.root.rotation.y = side; // 3/4 profile so strides and the swing arc read
          a.play(cols[i]![0], 0);
          placed[placed.length - actors.length + i]!.t = cols[i]![1];
          if (cols[i]![0] === 'letGo') a.setEyes(cols[i]![1] < rel ? 'closed' : 'happy');
        });
      }
      target.addScaledVector(D, 0.75);
      break;
    }
    case 'swing':
    case 'letgo': {
      // consecutive on-twos poses of one action (the frames a player actually sees), 3/4 profile
      const clip: ClipName = state.view === 'swing' ? 'swing' : 'letGo';
      const total = state.view === 'swing' ? 0.41 : 1.84;
      const times = twosTimes(clip, total, state.view === 'swing' ? 99 : 8);
      const pickT = state.view === 'swing' ? times : [0.15, 0.3, 0.7, 1.1, 1.18, 1.32, 1.5, total];
      const labels = pickT.map((t) => `${Math.round(t * 1000)}${keyName(clip, t)}`);
      const actors = row(Array(pickT.length).fill(state.who), 0.9, 0, labels);
      const side = yawToward(new Vector3(Math.sin(YAW), 0, Math.cos(YAW)).addScaledVector(R, 1.5).normalize());
      actors.forEach((a, i) => {
        a.root.rotation.y = side;
        a.play(clip, 0);
        placed[placed.length - actors.length + i]!.t = pickT[i]!;
        if (clip === 'letGo') a.setEyes(pickT[i]! < 1.1 ? 'closed' : 'happy');
      });
      break;
    }
    case 'turn': {
      const yaws = [0, -45, -90, -135, 180, 135, 90, 45];
      const actors = row(Array(yaws.length).fill(state.who), 0.85, 0, yaws.map((y) => `${y}°`));
      actors.forEach((a, i) => { a.root.rotation.y = facingCamera + (yaws[i]! * Math.PI) / 180; });
      break;
    }
    case 'moment': {
      // Pell's first rain (WORLD §6, beat 3): the bees fly, Pell cries and blames pollen; the player stays beside them.
      // Two characters 1.2 tiles apart, 3/4 to camera, each turned ~30° toward the other (ART_DIRECTION §6 staging test).
      const C = new Vector3(Math.sin(YAW), 0, Math.cos(YAW));
      const pell = addActor('pell', R.clone().multiplyScalar(-0.6), 'Pell', yawToward(C.clone().addScaledVector(R, 0.6).normalize()));
      const you = addActor('player', R.clone().multiplyScalar(0.6), 'You', yawToward(C.clone().addScaledVector(R, -0.6).normalize()));
      pell.setEyes('wet');
      if (state.moment === 'a') {
        pell.setPosture('slumped');
        pell.setTilt(-8);
      } else {
        pell.setPosture('lifted');
        pell.setTilt(-10);
      }
      you.setEyes('open');
      you.setPosture('leanIn');
      you.setTilt(10);
      hiveAt.copy(R).multiplyScalar(-1.9).addScaledVector(D, 1.2);
      const hive = buildHive(setMat);
      hive.position.copy(hiveAt);
      hive.rotation.y = YAW;
      stage.add(hive);
      rain = new Rain(setMat, new Vector3(0, 0, 0));
      scene.add(rain.mesh);
      bees = buildBees(setMat);
      scene.add(bees);
      target.set(0, 0.5, 0);
      break;
    }
  }
  if (state.freezeT !== null) for (const p of placed) p.actor.pose(p.t ?? state.freezeT);
  else for (const p of placed) if (p.t !== undefined) p.actor.pose(p.t);
  frameCamera();
  renderLabels();
}

// ── labels (DOM, under the feet) ──
function renderLabels(): void {
  labelLayer.innerHTML = '';
  labelLayer.style.display = state.labels ? '' : 'none';
  for (const p of placed) {
    if (!p.label) continue;
    const el = document.createElement('span');
    el.textContent = p.label;
    labelLayer.appendChild(el);
    (p as Placed & { el?: HTMLElement }).el = el;
  }
}
const v = new Vector3();
function placeLabels(): void {
  for (const p of placed as (Placed & { el?: HTMLElement })[]) {
    if (!p.el) continue;
    v.copy(p.actor.root.position).addScaledVector(D, -0.45).project(camera);
    p.el.style.left = `${((v.x + 1) / 2) * innerWidth}px`;
    p.el.style.top = `${((1 - v.y) / 2) * innerHeight}px`;
  }
}

// ── panel ──
function panel(): void {
  const el = document.createElement('div');
  el.className = 'panel';
  const sel = (label: string, opts: readonly (string | number)[], cur: string | number, on: (v: string) => void) => {
    const wrap = document.createElement('label');
    wrap.textContent = label;
    const s = document.createElement('select');
    for (const o of opts) s.add(new Option(String(o), String(o), false, String(o) === String(cur)));
    s.onchange = () => on(s.value);
    wrap.appendChild(s);
    el.appendChild(wrap);
  };
  const reload = () => {
    const p = new URLSearchParams({ view: state.view, zoom: String(state.zoom), anim: state.anim, eyes: state.eyes, posture: state.posture, tilt: String(state.tilt), grade: state.grade, moment: state.moment });
    location.search = p.toString();
  };
  sel('view', VIEWS, state.view, (x) => { state.view = x as View; reload(); });
  sel('zoom', ZOOMS, state.zoom, (x) => { state.zoom = Number(x); frameCamera(); });
  sel('anim', CLIP_NAMES, state.anim, (x) => { state.anim = x as ClipName; for (const p of placed) { p.t = undefined; p.actor.frozen = false; p.actor.play(state.anim); } });
  sel('eyes', EYES, state.eyes, (x) => { state.eyes = x as EyeState; for (const p of placed) p.actor.setEyes(state.eyes); });
  sel('posture', POSTURE_NAMES, state.posture, (x) => { state.posture = x as Posture; for (const p of placed) p.actor.setPosture(state.posture); });
  sel('tilt', [-12, -6, 0, 6, 12], state.tilt, (x) => { state.tilt = Number(x); for (const p of placed) p.actor.setTilt(state.tilt); });
  sel('grade', ['hubDay', 'springHeld'], state.grade, (x) => { state.grade = x as typeof state.grade; reload(); });
  sel('moment', ['a', 'b'], state.moment, (x) => { state.moment = x as typeof state.moment; reload(); });
  const lab = document.createElement('label');
  const cb = document.createElement('input');
  cb.type = 'checkbox';
  cb.checked = state.labels;
  cb.onchange = () => { state.labels = cb.checked; renderLabels(); };
  lab.append(cb, ' labels');
  el.appendChild(lab);
  const stats = document.createElement('pre');
  stats.className = 'stats';
  el.appendChild(stats);
  document.body.appendChild(el);
}

// ── stats + 8-actor CPU bench (mixer + expression layer + bone matrices) ──
/**
 * Foot slide of the player's walk at 1.5 / 2.5 / 3.5 m/s: the forward position of each boot sampled over a
 * cycle; while a boot travels backward relative to the body (the stance half) its ground speed = body speed + d(forward)/dt.
 * slipMps = mean |that|; slipPct = slipMps / body speed. Gait lift raises the boots, so a lifted boot is not "sliding".
 */
function gaitSlip(): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  const a = new ChibiActor(CHARACTERS.player!, actorMats, 99);
  a.root.rotation.y = 0; // forward = +z
  a.root.updateMatrixWorld(true);
  const inv = a.mesh.skeleton.boneInverses;
  for (const v of [1.5, 2.5, 3.5]) {
    a.play('walk', 0);
    a.setSpeed(v);
    const hz = walkCycleHz(v);
    const N = 48;
    const feet = ['legL', 'legR'].map((n) => {
      const i = a.bones.findIndex((b) => b.name === n);
      const rest = new Vector3(n === 'legL' ? 0.09 : -0.09, 0.01, 0.06);
      const pts: Vector3[] = [];
      for (let k = 0; k < N; k++) {
        a.pose((k / N) * (ANIM.walk.durationMs / 1000));
        a.root.updateMatrixWorld(true);
        pts.push(rest.clone().applyMatrix4(inv[i]!.clone().premultiply(a.bones[i]!.matrixWorld)));
      }
      return pts;
    });
    const dt = 1 / (hz * N);
    let sum = 0;
    let cnt = 0;
    let lift = 0;
    for (const pts of feet) {
      const ys = pts.map((p) => p.y);
      const lo = Math.min(...ys);
      const hi = Math.max(...ys);
      lift = Math.max(lift, hi - lo);
      for (let k = 0; k < N; k++) {
        const dz = (pts[(k + 1) % N]!.z - pts[(k + N - 1) % N]!.z) / (2 * dt);
        if (dz >= 0) continue; // swing phase (boot moving forward)
        sum += Math.abs(v + dz);
        cnt++;
      }
    }
    out[`${v}`] = { cycleHz: +hz.toFixed(2), slipMps: +(sum / cnt).toFixed(2), slipPct: Math.round((100 * sum) / cnt / v), bootLiftM: +lift.toFixed(3) };
  }
  return out;
}

function bench8(frames = 300): number {
  const ids = ['player', 'wyn', 'corwin', 'pell', 'fen', 'oswin', 'player', 'pell'];
  const actors = ids.map((id, i) => new ChibiActor(CHARACTERS[id]!, actorMats, i));
  actors.forEach((a, i) => a.play(i % 2 ? 'walk' : 'idle', 0));
  for (let f = 0; f < 30; f++) for (const a of actors) a.update(1 / 60);
  const t0 = performance.now();
  for (let f = 0; f < frames; f++) {
    for (const a of actors) {
      a.update(1 / 60);
      a.root.updateMatrixWorld(true);
      a.mesh.skeleton.update();
    }
  }
  return (performance.now() - t0) / frames;
}

const perChar = Object.fromEntries(
  [...LINEUP].map((id) => {
    const a = new ChibiActor(CHARACTERS[id]!, actorMats);
    return [id, {
      triangles: a.built.triangles, visible: a.built.triangles - hiddenEyeTriangles(a.built), faceVariantTris: faceTriangleShare(a.built),
      bones: a.bones.length, heightM: +a.built.height.toFixed(3), draws: a.ink ? 2 : 1, secondary: SECONDARY[id]?.what ?? '',
    }];
  }),
);
/**
 * Contrast gate (ART_DIRECTION §6): read the rendered coat (lit chest) and the grass beside the player
 * from the drawing buffer, plus every coat ramp band as rendered by the shader math.
 */
function readPx(world: Vector3, win = 2): string {
  const gl = renderer.getContext();
  const b = renderer.getDrawingBufferSize(new Vector2());
  const p = world.clone().project(camera);
  const x = Math.round(((p.x + 1) / 2) * b.x);
  const y = Math.round(((p.y + 1) / 2) * b.y);
  const n = win * 2 + 1;
  const buf = new Uint8Array(n * n * 4);
  gl.readPixels(x - win, y - win, n, n, gl.RGBA, gl.UNSIGNED_BYTE, buf);
  const counts = new Map<string, number>();
  for (let i = 0; i < n * n; i++) {
    const h = rgbToHex([buf[i * 4]! / 255, buf[i * 4 + 1]! / 255, buf[i * 4 + 2]! / 255]);
    counts.set(h, (counts.get(h) ?? 0) + 1);
  }
  return [...counts.entries()].sort((a, c) => c[1] - a[1])[0]![0];
}
function measure(): Record<string, unknown> | null {
  const pl = placed.find((p) => p.actor.def.id === 'player');
  if (!pl) return null;
  const a = pl.actor;
  a.root.updateMatrixWorld(true);
  const chest = new Vector3();
  a.bones[2]!.getWorldPosition(chest); // spine
  const fwd = new Vector3(Math.sin(a.root.rotation.y), 0, Math.cos(a.root.rotation.y));
  const coatPx = readPx(chest.clone().add(new Vector3(0, 0.1, 0)).addScaledVector(fwd, 0.14), 1);
  const skirtPx = readPx(a.root.position.clone().add(new Vector3(0, 0.2, 0)).addScaledVector(fwd, 0.16).addScaledVector(R, 0.08), 1);
  const grassPx = readPx(a.root.position.clone().addScaledVector(R, 0.55).addScaledVector(D, 0.15), 2);
  const row = atlas.row(a.def.palette.main);
  const bands = atlas.ramp(row);
  return {
    coatToken: a.def.palette.main, coatBands: bands, coatPx, skirtPx, grassPx, grassToken: '#7fae5c',
    coatPxVsGrassPx: +contrast(coatPx, grassPx).toFixed(2), skirtPxVsGrassPx: +contrast(skirtPx, grassPx).toFixed(2),
    bandsVsGrassPx: bands.map((h) => +contrast(h, grassPx).toFixed(2)),
    tokenVsGrassToken: +contrast(a.def.palette.main, '#7fae5c').toFixed(2),
    inkVsGrassPx: +contrast('#2e2230', grassPx).toFixed(2),
  };
}

const lab = { ready: false, stats: { gait: null as unknown, perChar, bench8Ms: 0, draws: 0, triangles: 0, view: state.view, zoom: state.zoom, measure: null as Record<string, unknown> | null } };
(window as unknown as { __lab: typeof lab }).__lab = lab;

// ── loop ──
const timer = new Timer();
let simT = 0;
function frame(now?: number): void {
  timer.update(now);
  const dt = state.freezeT !== null ? 0 : Math.min(timer.getDelta(), 1 / 20);
  simT += dt;
  for (const p of placed) p.actor.update(dt);
  placed.forEach((p, i) => {
    const r = 0.16 + 0.06 * p.actor.def.girth;
    setBlob(blobs, i, p.actor.root.position.x, p.actor.root.position.z, r);
  });
  blobs.count = placed.length;
  const tt = state.freezeT ?? simT;
  if (rain) rain.update(state.freezeT !== null ? 0 : dt);
  if (bees) updateBees(bees, hiveAt, tt + 0.7);
  updateIslaFrame(shared, tt, target, shared.uniforms.uResolution.value.x, shared.uniforms.uResolution.value.y);
  renderer.info.reset();
  renderer.render(scene, camera);
  lab.stats.draws = renderer.info.render.calls;
  lab.stats.triangles = renderer.info.render.triangles;
  if (state.freezeT !== null) lab.stats.measure = measure();
  placeLabels();
  const pre = document.querySelector('.stats');
  if (pre) {
    const pc = Object.entries(perChar).map(([k, s]) => `${k.padEnd(7)} ${String(s.triangles).padStart(5)} tris  ${s.heightM} m`).join('\n');
    pre.textContent = `draws ${lab.stats.draws} · tris ${lab.stats.triangles}\n8-actor CPU ${lab.stats.bench8Ms.toFixed(3)} ms/frame\n${pc}`;
  }
  if (state.freezeT === null) requestAnimationFrame(frame);
}

if (!state.shot) panel();
document.body.classList.toggle('shot', state.shot);
addEventListener('resize', frameCamera);
buildView();
lab.stats.bench8Ms = bench8();
/**
 * Corwin's lantern is the pack model (D-037), not code: hang the asset manifest's `lantern` model (the
 * Architect's bundles in public/assets) on his pole's hook socket. Optional: the lab still runs without it
 * (and says why in the console) while the curation is in flux.
 */
async function hangLanterns(): Promise<void> {
  const corwins = placed.filter((p) => p.actor.def.id === 'corwin');
  if (!corwins.length) return;
  const loader = new GLTFLoader().setDRACOLoader(new DRACOLoader().setDecoderPath('./draco/'));
  const manifest = (await (await fetch('./assets/manifest.json')).json()) as { packs: Record<string, { bundle: string }>; models: Record<string, { pack: string }> };
  const pack = manifest.models.lantern?.pack;
  if (!pack) throw new Error('no lantern in the asset manifest');
  const gltf = await loader.loadAsync(`./${manifest.packs[pack]!.bundle}`);
  const node = gltf.scene.getObjectByName('lantern');
  if (!node) throw new Error(`bundle ${pack} lacks the lantern node`);
  const box = new Box3().setFromObject(node);
  const size = box.getSize(new Vector3());
  const k = 0.2 / size.y; // a hand lantern about 0.2 m tall
  for (const c of corwins) {
    const sock = c.actor.socket('lantern');
    if (!sock) continue;
    const inst = node.clone(true) as Object3D;
    inst.traverse((o) => {
      const m = o as Mesh;
      if (m.isMesh) {
        const src = m.material as MeshStandardMaterial;
        m.material = createIslaMaterial({ shared, atlas: src.map ?? null, variant: 'pack-castle', rim: true, grain: false });
      }
    });
    inst.scale.setScalar(k);
    inst.position.set(-(box.min.x + size.x / 2) * k, -box.max.y * k, -(box.min.z + size.z / 2) * k);
    sock.add(inst);
  }
}

Promise.all([renderer.compileAsync(scene, camera), hangLanterns().catch((e: unknown) => console.warn('lantern not attached:', e))]).then(() => {
  frame();
  if (state.freezeT !== null) frame();
  requestAnimationFrame(() => { lab.ready = true; });
});
