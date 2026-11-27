/**
 * S2 character lab (character.html). Lineup, expression/posture/action sheets and a two-character
 * Moment on a small diorama, through the game camera (perspective, FOV 22°, pitch 40°, yaw 45°).
 * URL params drive everything so the headless capture script can take stills:
 *   ?view=lineup|expressions|postures|actions|moment &zoom=9|12|16 &anim= &eyes= &posture= &tilt=
 *   &grade=hubDay|springHeld &t=<seconds: freeze all clips at t> &shot=1 (hide panel) &labels=0|1
 */
import { CanvasTexture, Group, PerspectiveCamera, Scene, SRGBColorSpace, Timer, Vector2, Vector3, WebGLRenderer } from 'three';
import {
  ChibiActor, CHARACTERS, CLIP_NAMES, type ClipName, EYES, type EyeState, faceTriangleShare, LINEUP, POSTURE_NAMES,
  type Posture, SWING_TICKS, swingImpactMs,
} from './render/character';
import {
  buildBees, buildBlobs, buildDiorama, buildHive, buildSea, Rain, setBlob, updateBees,
} from './render/character/lab/diorama';
import {
  applyGrade, createIslaMaterial, createIslaShared, GRADES, type IslaGrade, updateIslaFrame,
} from './render/materials/IslaMaterial';

type View = 'lineup' | 'expressions' | 'postures' | 'actions' | 'moment';
const VIEWS: View[] = ['lineup', 'expressions', 'postures', 'actions', 'moment'];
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
const actorMat = createIslaMaterial({ shared, vertexColors: true, variant: 'actor', rim: true, grain: true });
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
  const a = new ChibiActor(CHARACTERS[id]!, actorMat, seed);
  a.root.position.copy(pos).setY(0);
  a.root.rotation.y = yaw;
  stage.add(a.root);
  placed.push({ actor: a, label });
  return a;
}

const yawToward = (dir: Vector3) => Math.atan2(dir.x, dir.z);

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
      const cols: [ClipName, number, string][] = [['idle', 0.6, 'idle'], ['walk', 0.125, 'walk'], ['swing', 0.1, 'wind-up'], ['swing', swingImpactMs / 1000, `impact t${SWING_TICKS.impactTick}`], ['letGo', 0.6, 'let go']];
      for (const [d, id] of [[1.5, 'oswin'], [0, 'player']] as const) {
        const actors = row(Array(cols.length).fill(id), 1.05, d, d === 0 ? cols.map((c) => c[2]) : []);
        const side = yawToward(new Vector3(Math.sin(YAW), 0, Math.cos(YAW)).addScaledVector(R, 1.5).normalize());
        actors.forEach((a, i) => {
          a.root.rotation.y = side; // 3/4 profile so strides and the swing arc read
          a.play(cols[i]![0], 0);
          placed[placed.length - actors.length + i]!.t = cols[i]![1];
          if (cols[i]![0] === 'letGo') a.setEyes('closed');
        });
      }
      target.addScaledVector(D, 0.75);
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
function bench8(frames = 300): number {
  const ids = ['player', 'wyn', 'corwin', 'pell', 'fen', 'oswin', 'player', 'pell'];
  const actors = ids.map((id, i) => new ChibiActor(CHARACTERS[id]!, actorMat, i));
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
    const a = new ChibiActor(CHARACTERS[id]!, actorMat);
    return [id, { triangles: a.built.triangles, faceVariantTris: faceTriangleShare(a.built), bones: a.bones.length, heightM: +a.built.height.toFixed(3) }];
  }),
);
const lab = { ready: false, stats: { perChar, bench8Ms: 0, draws: 0, triangles: 0, view: state.view, zoom: state.zoom } };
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
renderer.compileAsync(scene, camera).then(() => {
  frame();
  if (state.freezeT !== null) frame();
  requestAnimationFrame(() => { lab.ready = true; });
});
