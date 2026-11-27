/**
 * Character kit v2 (D-038): silhouette-first construction. One def → one merged, indexed geometry in
 * the character vertex format (shapes.ts `part`): every vertex rigidly weighted to one bone, a ramp
 * row, crease/unlit/ink flags and a smooth normal for the ink hull. One SkinnedMesh + one ink hull
 * sharing the same geometry and skeleton; 15 bones (≤16 budget).
 *
 * Rules (pixel-explainer-reels "Construction"): no raw sphere/box stacks. Round masses are lathed from
 * a designed profile (sharp rows = crease rings: hems, cuffs, brims, quilting); flat masses are 2D
 * outlines (10–25 points, sharp tips tagged) extruded with a small bevel, mirrored when symmetric and
 * wrapped around the body when they lie on it (fringe, lapels, apron, shawl point, beard). Decals sit
 * flush on the faceted head (ray-projected). Secondary piece (scarf tail, bun, coat tails, veil,
 * apron skirt) hangs on the `sway` bone with its pivot at the attachment.
 */
import { BufferGeometry, Mesh, Raycaster, Vector3 } from 'three';
import type { CharacterDef } from './defs';
import { B, BONES, type BoneName } from './expressions';
import { hoe, lanternPole, type Piece, ruler, sketchboard, smoker, wateringCan } from './items';
import {
  disc, extrude, flat, lathe, mergeParts, mirrorX, part, place, type Pt, tris, wrapY,
} from './shapes';
import type { RampAtlas } from '../materials/ramps';

export const PARENT: Record<BoneName, BoneName | null> = {
  root: null, hips: 'root', spine: 'hips', head: 'spine', armL: 'spine', armR: 'spine',
  legL: 'hips', legR: 'hips', prop: 'armR', sway: 'spine',
  eyeOpen: 'head', eyeClosed: 'head', eyeHappy: 'head', eyeWide: 'head', eyeWet: 'head',
};

export interface HeadFrame { center: Vector3; radii: Vector3 }

export interface BuiltCharacter {
  def: CharacterDef;
  geometry: BufferGeometry;
  /** Bind-pose bone positions in model space, indexed like BONES. */
  bonePos: Vector3[];
  /** Parent per bone (the sway bone's parent depends on the character). */
  parents: Record<BoneName, BoneName | null>;
  triangles: number;
  height: number;
  head: HeadFrame;
  /** Model-space sockets for pack models (e.g. Corwin's lantern hook on the prop bone). */
  sockets: Record<string, { bone: BoneName; pos: Vector3 }>;
}

const EYE_DARK = '#2e2433';
const EYE_HI = '#f6efe0';
const SHEEN = '#cfe4ee';
const TEAR = '#c3e2f0';
const BLUSH = '#e8837a';
const PENCIL = '#e0b84a';

const D2R = Math.PI / 180;
const cache = new Map<string, BuiltCharacter>();

function mixHex(a: string, b: string, t: number): string {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const A = p(a);
  const Bc = p(b);
  return '#' + A.map((v, i) => Math.round(v + (Bc[i]! - v) * t).toString(16).padStart(2, '0')).join('');
}

/** Head lathe profile (bottom → top) for half-width rx, half-height ry. */
function headProfile(rx: number, ry: number): Pt[] {
  return [[0.001, -ry], [0.5 * rx, -0.93 * ry], [0.86 * rx, -0.62 * ry], [rx, -0.12 * ry], [0.97 * rx, 0.34 * ry], [0.78 * rx, 0.74 * ry], [0.42 * rx, 0.97 * ry], [0.001, ry]];
}

export function buildCharacter(def: CharacterDef, atlas: RampAtlas): BuiltCharacter {
  const ck = `${def.id}|${atlas.texture.uuid}`;
  const hit = cache.get(ck);
  if (hit) return hit;
  const P = def.palette;
  const w = def.girth;
  const parts: BufferGeometry[] = [];
  const add = (g: BufferGeometry, bone: BoneName, token: string, o: { ink?: number; unlit?: number; crease?: number; soft?: boolean } = {}) =>
    parts.push(part(g, { bone: B[bone], row: atlas.row(token), ...o }));
  const addPieces = (pcs: Piece[], bone: BoneName, at: (g: BufferGeometry) => BufferGeometry) => {
    for (const p of pcs) add(at(p.g), bone, p.token, { ...(p.ink === undefined ? {} : { ink: p.ink }), ...(p.unlit === undefined ? {} : { unlit: p.unlit }) });
  };

  // ── layout (same skeleton proportions as v1, so clips and postures carry over) ──
  const footH = 0.05;
  const legLen = 0.19 * def.legScale;
  const hipY = footH + legLen;
  const torsoH = 0.34 * def.torsoScale;
  const neckY = hipY + torsoH;
  const waistY = hipY + 0.05;
  const kneeY = footH + legLen * 0.5;
  const bodyR = 0.15 * w;
  const zs = 0.86; // bodies are a little shallower than wide
  const shoulderX = bodyR + 0.012;
  const shoulderY = neckY - 0.06;
  const armLen = Math.max(0.17, (shoulderY - hipY) * 0.92);
  const armOut = 7;
  const armR = 0.044 + 0.006 * (w - 1);
  const legX = 0.055 + 0.03 * w;
  const [hrx, hry, hrz] = def.head;
  const hc = new Vector3(0, neckY + hry * 0.86, 0.012);
  const head: HeadFrame = { center: hc.clone(), radii: new Vector3(hrx, hry, hrz) };
  const handOff = Math.sin(armOut * D2R) * armLen;
  const hand = (side: 1 | -1) => new Vector3(side * (shoulderX + handOff), shoulderY - armLen * Math.cos(armOut * D2R), 0.01);
  const HR = hand(-1);
  const parents: Record<BoneName, BoneName | null> = { ...PARENT };
  const sockets: BuiltCharacter['sockets'] = {};

  const bonePos: Vector3[] = BONES.map(() => new Vector3());
  bonePos[B.hips]!.set(0, hipY, 0);
  bonePos[B.spine]!.set(0, waistY, 0);
  bonePos[B.head]!.set(0, neckY, 0);
  bonePos[B.armL]!.set(shoulderX, shoulderY, 0);
  bonePos[B.armR]!.set(-shoulderX, shoulderY, 0);
  bonePos[B.legL]!.set(legX, hipY, 0);
  bonePos[B.legR]!.set(-legX, hipY, 0);
  bonePos[B.prop]!.copy(HR);
  for (const e of ['eyeOpen', 'eyeClosed', 'eyeHappy', 'eyeWide', 'eyeWet'] as const) bonePos[B[e]]!.copy(hc);
  const setSway = (parent: BoneName, pivot: Vector3) => { parents.sway = parent; bonePos[B.sway]!.copy(pivot); };
  setSway('spine', new Vector3(0, neckY, 0));

  /** Body lathe (z squashed), placed at model origin. */
  const body = (profile: Pt[], seg = 10, zScale = zs) => place(lathe(profile, seg), { scale: [1, 1, zScale] });

  // ── legs + boots ──
  const legRad = 0.046 * (0.82 + 0.18 * w);
  const bootW = 0.07 * (0.86 + 0.14 * w);
  // side profile, toe at +x (becomes +z): rounded toe, flat sole, heel notch
  const boot: Pt[] = [[-0.055, 0, 's'], [0.07, 0, 's'], [0.1, 0.018], [0.098, 0.045], [0.06, 0.068], [-0.025, 0.074], [-0.058, 0.05, 's']];
  for (const side of [1, -1] as const) {
    const bone = side === 1 ? 'legL' : 'legR';
    add(place(lathe([[legRad * 0.82, footH + 0.02], [legRad, footH + legLen * 0.55], [legRad * 0.92, hipY + 0.01], [0.001, hipY + 0.02]], 6), { pos: [side * legX, 0, 0] }), bone, P.legs);
    add(place(extrude(boot, { depth: bootW, bevel: 0, smoothIt: 0 }), { rot: [0, -90, 0], pos: [side * legX, -0.005, 0.0] }), bone, P.shoe, { crease: 0 });
  }

  // ── arms: lathed sleeve with a cuff crease, mitten hands ──
  const sleeveR = def.outfit === 'jumper' ? armR + 0.014 : def.outfit === 'smock' ? armR + 0.01 : armR;
  for (const side of [1, -1] as const) {
    const bone = side === 1 ? 'armL' : 'armR';
    const sh = new Vector3(side * shoulderX, shoulderY, 0);
    const at = (g: BufferGeometry) => place(g, { rot: [0, 0, side * armOut], pos: [sh.x, sh.y, 0.005] });
    if (def.outfit === 'apron') {
      // rolled sleeves: short sleeve + bare forearm
      add(at(lathe([[0.001, 0.012], [sleeveR + 0.008, 0.0], [sleeveR + 0.01, -armLen * 0.42, 's'], [0.001, -armLen * 0.43]], 6)), bone, P.main);
      add(at(lathe([[armR * 0.82, -armLen * 0.4], [armR * 0.86, -armLen * 0.85], [0.001, -armLen * 0.86]], 6)), bone, P.skin);
    } else {
      const cuff = def.outfit === 'jumper' ? P.second : def.outfit === 'oilskin' ? mixHex(P.main, '#6e4a33', 0.25) : P.main;
      add(at(lathe([[0.001, 0.012], [sleeveR * 1.04, 0.0], [sleeveR * 0.96, -armLen * 0.72, 's']], 6)), bone, P.main);
      add(at(lathe([[sleeveR * 0.96, -armLen * 0.72, 's'], [sleeveR * 1.02, -armLen * 0.8], [sleeveR * 0.9, -armLen * 0.86, 's'], [0.001, -armLen * 0.87]], 6)), bone, cuff);
    }
    const h = hand(side);
    const hr = def.outfit === 'jumper' ? 0.04 : 0.05;
    add(place(lathe([[0.001, -hr * 1.05], [hr * 0.92, -hr * 0.45], [hr * 0.95, hr * 0.35], [0.001, hr * 0.95]], 6), { pos: [h.x, h.y, h.z] }), bone, def.outfit === 'smock' ? P.second : P.skin, { soft: true });
  }

  // ── torso by outfit ──
  const upper = (r0: number, rMid: number, rTop: number, extra: Pt[] = []): Pt[] => [
    [r0, waistY - 0.02], ...extra, [rMid, (waistY + neckY) / 2], [rTop, neckY - 0.035], [0.075, neckY + 0.002], [0.001, neckY + 0.012],
  ];
  switch (def.outfit) {
    case 'coat': {
      // A-line travelling coat: flared skirt with a sharp hem, belt, lapels, two buttons
      add(body([[0.198 * w, kneeY - 0.01, 's'], [0.188 * w, kneeY + 0.03], [0.168 * w, hipY], [0.155 * w, waistY + 0.04]]), 'hips', P.main);
      add(body(upper(0.155 * w, 0.158 * w, 0.13 * w)), 'spine', P.main);
      add(body([[0.161 * w, waistY - 0.004, 's'], [0.161 * w, waistY + 0.03, 's']], 10), 'spine', P.accent);
      const lapel: Pt[] = [[0, 0.0, 's'], [0.07, 0.11, 's'], [0.03, 0.12, 's']];
      for (const s of [1, -1]) {
        const g = extrude(lapel.map(([x, y, f]): Pt => (f ? [s * x, y, 's'] : [s * x, y])), { depth: 0.01, bevel: 0.004, smoothIt: 0 });
        add(place(wrapY(g, 0.15 * w), { rot: [-8, 0, 0], pos: [s * 0.012, waistY + 0.075, 0.15 * w * zs + 0.004] }), 'spine', mixHex(P.main, '#2e2433', 0.18));
      }
      for (const y of [waistY + 0.075, hipY - 0.04]) {
        add(place(disc(0.013, 0.013, 6), { pos: [0, y, (y > hipY ? 0.156 : 0.172) * w * zs + 0.006] }), y > hipY ? 'spine' : 'hips', P.accent, { ink: 0 });
      }
      break;
    }
    case 'shawlDress': {
      add(body([[0.218 * w, footH + 0.02, 's'], [0.205 * w, kneeY], [0.168 * w, hipY], [0.142 * w, waistY + 0.05]]), 'hips', P.main);
      add(body(upper(0.142 * w, 0.148 * w, 0.122 * w)), 'spine', P.main);
      // apron: a rounded-bottom panel wrapped on the skirt front
      const apronHalf: Pt[] = [[0, 0.0], [0.1, 0.0], [0.115, 0.02, 's'], [0.11, -0.16], [0.09, -0.2], [0, -0.215]];
      const ap = extrude(mirrorX(apronHalf), { depth: 0.008, bevel: 0.004, smoothIt: 0 });
      add(place(wrapY(ap, 0.19 * w), { rot: [-6, 0, 0], pos: [0, hipY + 0.06, 0.178 * w * zs + 0.004] }), 'hips', P.accent);
      // triangle shawl: a cone over the shoulders, sharp lower edge, plus the point down the back
      add(body([[0.18 * w + 0.075, shoulderY - 0.16, 's'], [0.17 * w + 0.07, shoulderY - 0.1], [0.14 * w + 0.055, shoulderY + 0.005], [0.1, neckY + 0.01], [0.065, neckY + 0.025]], 12, 0.92), 'spine', P.second);
      const pointHalf: Pt[] = [[0, 0.0], [0.16, 0.0, 's'], [0, -0.17, 's']];
      add(place(wrapY(extrude(mirrorX(pointHalf), { depth: 0.012, bevel: 0.005, smoothIt: 0 }), 0.2 * w + 0.03), { rot: [0, 180, 0], pos: [0, shoulderY - 0.14, -(0.19 * w * 0.92) - 0.04] }), 'spine', P.second);
      add(place(disc(0.026, 0.026, 8), { pos: [0, shoulderY - 0.09, 0.19 * w * 0.92 + 0.03] }), 'spine', P.accent, { ink: 0 });
      break;
    }
    case 'oilskin': {
      // long oilskin: hem near the ankle, collar ring, three toggles; split coat tails on the sway bone
      add(body([[0.205 * w, footH + 0.07, 's'], [0.192 * w, kneeY], [0.168 * w, hipY], [0.15 * w, waistY + 0.05]]), 'hips', P.main);
      add(body(upper(0.152 * w, 0.158 * w, 0.13 * w)), 'spine', P.main);
      add(lathe([[0.07, neckY - 0.06, 's'], [0.125, neckY - 0.03], [0.12, neckY + 0.02], [0.08, neckY + 0.035, 's'], [0.07, neckY + 0.0]], 10), 'spine', P.second);
      for (let i = 0; i < 3; i++) {
        const y = waistY + 0.02 + i * ((neckY - waistY - 0.09) / 2);
        add(place(flat([[-0.02, -0.008], [0.02, -0.008], [0.02, 0.008], [-0.02, 0.008]]), { pos: [0, y, 0.158 * w * zs + 0.004] }), 'spine', P.second, { ink: 0 });
      }
      const tailHalf: Pt[] = [[0, 0.0], [0.15, 0.0], [0.17, -0.3, 's'], [0.06, -0.33, 's'], [0.0, -0.26, 's']];
      const tails = place(wrapY(extrude(mirrorX(tailHalf), { depth: 0.014, bevel: 0.005, smoothIt: 0 }), 0.2 * w), { rot: [0, 180, 0], pos: [0, waistY, -(0.168 * w * zs) - 0.012] });
      add(tails, 'sway', P.main);
      setSway('hips', new Vector3(0, waistY, -(0.168 * w * zs)));
      break;
    }
    case 'smock': {
      // padded smock: quilting as sharp profile rows → crease rings that catch light
      add(body([[0.172 * w, kneeY + 0.04, 's'], [0.19 * w, hipY - 0.02], [0.18 * w, hipY + 0.02, 's'], [0.17 * w, waistY + 0.05]]), 'hips', P.main);
      add(body([[0.17 * w, waistY - 0.02], [0.182 * w, waistY + 0.05], [0.172 * w, waistY + 0.09, 's'], [0.176 * w, (waistY + neckY) / 2 + 0.03], [0.165 * w, (waistY + neckY) / 2 + 0.06, 's'], [0.14 * w, neckY - 0.035], [0.075, neckY + 0.002], [0.001, neckY + 0.012]]), 'spine', P.main);
      add(body([[0.192 * w, hipY - 0.03, 's'], [0.192 * w, hipY - 0.005, 's'], [0.001, hipY - 0.004]], 12), 'hips', P.second);
      break;
    }
    case 'jumper': {
      // oversized jumper: wide body to mid-thigh, ribbed hem band and collar in the second colour
      add(body([[0.2 * w + 0.035, hipY - 0.05], [0.198 * w + 0.035, hipY], [0.18 * w + 0.025, waistY + 0.05]]), 'hips', P.main);
      add(body([[0.196 * w + 0.03, hipY - 0.085, 's'], [0.2 * w + 0.036, hipY - 0.065], [0.2 * w + 0.036, hipY - 0.05, 's'], [0.001, hipY - 0.049]], 12), 'hips', P.second);
      add(body(upper(0.18 * w + 0.025, 0.18 * w + 0.025, 0.15 * w + 0.015)), 'spine', P.main);
      add(lathe([[0.06, neckY - 0.04, 's'], [0.098, neckY - 0.02], [0.092, neckY + 0.02, 's'], [0.06, neckY + 0.01]], 10), 'spine', P.second);
      break;
    }
    case 'apron': {
      // broad, square: an 8-sided torso (flat bands read as planes), leather apron wrapped on the front
      add(place(lathe([[0.2 * w * 0.82, hipY - 0.06, 's'], [0.2 * w * 0.85, hipY + 0.05], [0.001, hipY + 0.051]], 8), { rot: [0, 22.5, 0], scale: [1, 1, 0.8] }), 'hips', P.second);
      add(place(lathe([[0.19 * w * 0.86, waistY - 0.02], [0.2 * w * 0.88, (waistY + neckY) / 2], [0.17 * w * 0.86, neckY - 0.04, 's'], [0.075, neckY + 0.002], [0.001, neckY + 0.012]], 8), { rot: [0, 22.5, 0], scale: [1, 1, 0.8] }), 'spine', P.main);
      const bibHalf: Pt[] = [[0, 0.0], [0.1, 0.0, 's'], [0.11, -0.14], [0.0, -0.14]];
      add(place(wrapY(extrude(mirrorX(bibHalf), { depth: 0.01, bevel: 0.004, smoothIt: 0 }), 0.2), { pos: [0, neckY - 0.05, 0.2 * w * 0.88 * 0.8 + 0.008] }), 'spine', P.accent);
      const skirtHalf: Pt[] = [[0, 0.0], [0.16, 0.0], [0.17, -0.2, 's'], [0.0, -0.21]];
      const pocket: Pt[] = [[-0.06, -0.06, 's'], [0.06, -0.06, 's'], [0.06, -0.12], [-0.06, -0.12]];
      add(place(wrapY(extrude(mirrorX(skirtHalf), { depth: 0.012, bevel: 0.005, smoothIt: 0 }), 0.22), { pos: [0, 0, 0] }).translate(0, waistY + 0.02, 0.2 * w * 0.85 * 0.8 + 0.012), 'sway', P.accent);
      add(place(wrapY(flat(pocket), 0.22), { pos: [0, waistY + 0.02, 0.2 * w * 0.85 * 0.8 + 0.0195] }), 'sway', mixHex(P.accent, '#5b4030', 0.35), { ink: 0 });
      setSway('hips', new Vector3(0, waistY + 0.02, 0.2 * w * 0.85 * 0.8));
      break;
    }
  }

  // ── player extras: scarf (ring + swinging tail) and satchel ──
  if (def.scarf) {
    add(place(lathe([[0.09, neckY - 0.095, 's'], [0.15, neckY - 0.075], [0.158, neckY - 0.045], [0.125, neckY - 0.008, 's'], [0.085, neckY - 0.02]], 10), { scale: [1, 1, 0.92] }), 'spine', P.second);
    const knot = new Vector3(0.065, neckY - 0.07, 0.13);
    const tailOut: Pt[] = [[-0.03, 0.0], [0.03, 0.0], [0.034, -0.15], [0.02, -0.17, 's'], [0.008, -0.15, 's'], [-0.006, -0.17, 's'], [-0.018, -0.15, 's'], [-0.034, -0.16, 's']];
    add(place(extrude(tailOut, { depth: 0.022, bevel: 0.006, smoothIt: 0 }), { rot: [-12, 20, 0], pos: [knot.x, knot.y, knot.z + 0.01] }), 'sway', P.second);
    setSway('spine', knot);
  }
  if (def.satchel) {
    const bagOut: Pt[] = [[-0.07, -0.06], [0.07, -0.06], [0.075, 0.05, 's'], [-0.075, 0.05, 's']];
    add(place(extrude(bagOut, { depth: 0.05, bevel: 0.012, smoothIt: 1 }), { rot: [0, 90, 0], pos: [0.185 * w + 0.03, hipY + 0.0, 0.02] }), 'hips', P.accent);
    const flapOut: Pt[] = [[-0.075, 0.05], [0.075, 0.05], [0.07, -0.01, 's'], [0.0, -0.03, 's'], [-0.07, -0.01, 's']];
    add(place(extrude(flapOut, { depth: 0.01, bevel: 0.004, smoothIt: 0 }), { rot: [0, 90, 0], pos: [0.185 * w + 0.064, hipY + 0.0, 0.02] }), 'hips', mixHex(P.accent, '#4a3833', 0.3));
    // strap across the chest: a long strip with interior points so it can bend round the body
    const strap: Pt[] = [];
    for (let i = 0; i <= 4; i++) strap.push([-0.2 + i * 0.1, 0.014]);
    for (let i = 4; i >= 0; i--) strap.push([-0.2 + i * 0.1, -0.014]);
    add(place(wrapY(extrude(strap, { depth: 0.01, bevel: 0, smoothIt: 0 }), 0.16 * w), { rot: [0, 0, -40], pos: [0, (shoulderY + waistY) / 2 + 0.01, 0.15 * w * zs + 0.006] }), 'spine', mixHex(P.accent, '#4a3833', 0.3));
  }

  // ── head (lathed, faceted for the decal projector) ──
  const headGeo = place(lathe(headProfile(hrx, hry), 10), { scale: [1, 1, hrz / hrx], pos: [hc.x, hc.y, hc.z] });
  const headMesh = new Mesh(headGeo.clone());
  headMesh.updateMatrixWorld();
  add(headGeo, 'head', P.skin, { soft: true });

  /** Head-local piece → model space. */
  const H = (g: BufferGeometry) => g.translate(hc.x, hc.y, hc.z);
  const hairCol = P.hair;
  const topCap = (grow: number, bottom: number) =>
    add(H(place(lathe([[hrx * grow, bottom * hry], [hrx * grow * 0.98, 0.55 * hry], [hrx * grow * 0.8, 0.86 * hry], [hrx * grow * 0.44, 1.06 * hry], [0.001, 1.11 * hry]], 10), { scale: [1, 1, hrz / hrx], rot: [-8, 0, 0] })), 'head', hairCol);
  const backHair = (drop: number, grow = 1.06) =>
    add(H(place(lathe([[hrx * 0.88, -drop * hry, 's'], [hrx * grow, -0.2 * hry], [hrx * grow * 1.01, 0.32 * hry]], 9, Math.PI * 0.32, Math.PI * 1.36), { scale: [1, 1, hrz / hrx] })), 'head', hairCol);
  const fringe = (half: Pt[], y: number, tilt: number) => {
    const g = extrude(mirrorX(half.map(([x, yy, s]): Pt => (s ? [x * (hrx / 0.25), yy * (hry / 0.235), 's'] : [x * (hrx / 0.25), yy * (hry / 0.235)]))), { depth: 0.05, bevel: 0.01, smoothIt: 0 });
    add(H(place(wrapY(g, hrx * 1.02), { rot: [tilt, 0, 0], pos: [0, y * hry, hrz * 0.83] })), 'head', hairCol);
  };
  const sideLock = (side: 1 | -1, len: number, z = -0.01) => {
    const out: Pt[] = [[-0.03, 0.04], [0.03, 0.04], [0.035, -len * 0.7], [0.0, -len, 's'], [-0.03, -len * 0.6]];
    add(H(place(extrude(out, { depth: 0.04, bevel: 0.01, smoothIt: 0 }), { rot: [0, side * 80, side * -6], pos: [side * hrx * 0.93, -0.02, z] })), 'head', hairCol);
  };
  switch (def.hair) {
    case 'mop': {
      topCap(1.06, 0.36);
      backHair(0.55);
      fringe([[0, 0.07], [0.1, 0.066], [0.19, 0.035], [0.235, -0.02], [0.22, -0.085, 's'], [0.17, -0.025], [0.11, -0.07, 's'], [0.055, -0.02], [0.0, -0.06, 's']], 0.6, -30);
      sideLock(1, 0.12);
      sideLock(-1, 0.12);
      break;
    }
    case 'bunPencil':
    case 'bunBrush': {
      topCap(1.045, 0.18);
      backHair(0.4, 1.04);
      // swept-back front edge: a shallow band with a soft centre parting
      fringe([[0, 0.08], [0.12, 0.07], [0.21, 0.02], [0.24, -0.05, 's'], [0.17, -0.0], [0.08, 0.025], [0.0, 0.0, 's']], 0.5, -28);
      const brush = def.hair === 'bunBrush';
      const bun = new Vector3(brush ? 0.01 : 0, hry * 0.95 + 0.03, -hrz * 0.3).add(hc);
      add(place(lathe([[0.001, -0.075], [0.08, -0.06], [0.11, -0.005], [0.1, 0.055], [0.058, 0.095], [0.001, 0.104]], 8), { pos: [bun.x, bun.y, bun.z] }), 'sway', hairCol);
      add(place(lathe([[0.06, -0.068, 's'], [0.078, -0.05, 's']], 8), { pos: [bun.x, bun.y, bun.z] }), 'sway', brush ? P.second : mixHex(hairCol, '#5d5664', 0.3));
      if (brush) {
        add(place(lathe([[0.009, -0.13], [0.008, 0.08, 's'], [0.016, 0.1], [0.018, 0.16], [0.001, 0.2, 's']], 5), { rot: [0, 0, -28], pos: [bun.x - 0.01, bun.y + 0.02, bun.z] }), 'sway', P.propA);
        add(place(lathe([[0.016, 0.1], [0.019, 0.15], [0.001, 0.205, 's']], 5), { rot: [0, 0, -28], pos: [bun.x - 0.01, bun.y + 0.02, bun.z] }), 'sway', P.second);
        sideLock(1, 0.17, 0.03);
        sideLock(-1, 0.17, 0.03);
      } else {
        add(place(lathe([[0.001, -0.15, 's'], [0.012, -0.12], [0.012, 0.12, 's'], [0.014, 0.13], [0.001, 0.15]], 5), { rot: [0, 30, 62], pos: [bun.x, bun.y + 0.03, bun.z] }), 'sway', PENCIL);
      }
      setSway('head', bun.clone().add(new Vector3(0, -0.06, 0)));
      break;
    }
    case 'short': {
      if (def.hat === 'none') topCap(1.04, 0.3);
      backHair(0.45, 1.03);
      if (def.hat !== 'none') { sideLock(1, 0.09); sideLock(-1, 0.09); }
      break;
    }
    case 'none':
      break;
  }
  if (def.beard) {
    // one silhouette: wide at the cheeks, three sharp points at the chin, wrapped round the jaw
    const half: Pt[] = [[0, 0.02], [0.12, 0.03], [0.165, -0.015], [0.16, -0.08], [0.1, -0.17, 's'], [0.06, -0.14], [0.0, -0.22, 's']];
    add(H(place(wrapY(extrude(mirrorX(half), { depth: 0.07, bevel: 0.012, smoothIt: 0 }), hrx * 0.95), { rot: [10, 0, 0], pos: [0, -0.34 * hry, hrz * 0.6] })), 'head', P.hair);
    const mous: Pt[] = [[0, 0.012], [0.05, 0.016], [0.1, -0.02, 's'], [0.05, -0.012], [0, -0.02]];
    add(H(place(wrapY(extrude(mirrorX(mous), { depth: 0.03, bevel: 0.008, smoothIt: 0 }), hrx), { rot: [6, 0, 0], pos: [0, -0.4 * hry, hrz * 0.9] })), 'head', mixHex(P.hair, '#ffffff', 0.15));
  }

  // ── hats ──
  const top = hry * 0.72;
  switch (def.hat) {
    case 'wideBrim': {
      add(H(place(lathe([[0.001, -0.004], [0.34, -0.045], [0.372, -0.04, 's'], [0.362, -0.022, 's'], [0.19, 0.006], [0.182, 0.11], [0.152, 0.145, 's'], [0.001, 0.152]], 12), { rot: [6, 0, 0], pos: [0, top, 0] })), 'head', P.second);
      add(H(place(lathe([[0.188, 0.014, 's'], [0.186, 0.05, 's']], 12), { rot: [6, 0, 0], pos: [0, top, 0] })), 'head', P.accent);
      break;
    }
    case 'beeVeil': {
      const at = { rot: [-30, 0, 0] as [number, number, number], pos: [0, top, -0.035] as [number, number, number] };
      add(H(place(lathe([[0.001, -0.004], [0.29, -0.028], [0.31, -0.024, 's'], [0.296, -0.01, 's'], [0.176, 0.008], [0.176, 0.06], [0.155, 0.13], [0.09, 0.175], [0.001, 0.185]], 10), at)), 'head', P.accent);
      add(H(place(lathe([[0.178, 0.012, 's'], [0.178, 0.04, 's']], 10), at)), 'head', P.second);
      // veil pushed back: drapes from the brim round the back to the shoulders (sway bone, pivot at the brim)
      add(H(place(lathe([[0.33, -0.25, 's'], [0.315, -0.12], [0.298, -0.02]], 10, Math.PI * 0.62, Math.PI * 0.76), at)), 'sway', '#dcd8ce');
      setSway('head', hc.clone().add(new Vector3(0, top - 0.02, -0.09)));
      break;
    }
    case 'flatCap': {
      add(H(place(lathe([[hrx * 1.05, -0.01, 's'], [hrx * 1.08, 0.025], [hrx * 0.95, 0.06], [hrx * 0.5, 0.085], [0.001, 0.09]], 12), { scale: [1, 1, hrz / hrx], rot: [10, 0, 0], pos: [0, top + 0.0, 0.015] })), 'head', P.second);
      const peak: Pt[] = [[-0.15, 0.0, 's'], [0.15, 0.0, 's'], [0.12, 0.09], [0, 0.11], [-0.12, 0.09]];
      add(H(place(extrude(peak, { depth: 0.014, bevel: 0.005, smoothIt: 1 }), { rot: [-74, 0, 0], pos: [0, top - 0.002, hrz * 0.88] })), 'head', mixHex(P.second, '#2e2433', 0.25));
      break;
    }
    case 'none':
      break;
  }

  // ── face decals: flat shapes ray-projected flush onto the faceted head ──
  const ray = new Raycaster();
  const dir = new Vector3(0, 0, -1);
  const o = new Vector3();
  const decal = (pts: Pt[], bone: BoneName, color: string, off: number, unlit = 1) => {
    const g = flat(pts);
    const pos = g.getAttribute('position');
    const nor = g.getAttribute('normal');
    for (let i = 0; i < pos.count; i++) {
      o.set(hc.x + pos.getX(i), hc.y + pos.getY(i), hc.z + 1);
      ray.set(o, dir);
      const hit = ray.intersectObject(headMesh, false)[0];
      if (!hit || !hit.face) continue;
      const n = hit.face.normal;
      pos.setXYZ(i, hit.point.x + n.x * off, hit.point.y + n.y * off, hit.point.z + n.z * off);
      nor.setXYZ(i, n.x, n.y, n.z);
    }
    add(g, bone, color, { ink: 0, unlit });
  };
  const oval = (cx: number, cy: number, rx: number, ry: number, n = 10): Pt[] => Array.from({ length: n }, (_, i): Pt => [cx + Math.cos((i / n) * Math.PI * 2) * rx, cy + Math.sin((i / n) * Math.PI * 2) * ry]);
  const arc = (cx: number, cy: number, r: number, th: number, a0: number, a1: number, steps = 5): Pt[] => {
    const out: Pt[] = [];
    for (let i = 0; i <= steps; i++) { const t = (a0 + ((a1 - a0) * i) / steps) * D2R; out.push([cx + Math.cos(t) * (r + th / 2), cy + Math.sin(t) * (r + th / 2)]); }
    for (let i = steps; i >= 0; i--) { const t = (a0 + ((a1 - a0) * i) / steps) * D2R; out.push([cx + Math.cos(t) * (r - th / 2), cy + Math.sin(t) * (r - th / 2)]); }
    return out;
  };
  const brow = (cx: number, cy: number, len: number, th: number, ang: number): Pt[] => {
    const a = ang * D2R;
    const dx = (Math.cos(a) * len) / 2;
    const dy = (Math.sin(a) * len) / 2;
    const nx = (-Math.sin(a) * th) / 2;
    const ny = (Math.cos(a) * th) / 2;
    return [[cx - dx - nx, cy - dy - ny], [cx + dx - nx, cy + dy - ny], [cx + dx + nx, cy + dy + ny], [cx - dx + nx, cy - dy + ny]];
  };
  const tear = (cx: number, cy: number, r: number): Pt[] => [[cx, cy + r * 2.2, 's'], [cx + r * 0.9, cy + r * 0.3], [cx + r * 0.8, cy - r * 0.6], [cx, cy - r], [cx - r * 0.8, cy - r * 0.6], [cx - r * 0.9, cy + r * 0.3]];
  const ex = 0.094 * (hrx / 0.25);
  const browCol = mixHex(P.hair, EYE_DARK, def.hair === 'none' ? 0.6 : 0.4);
  for (const side of [1, -1] as const) {
    const cx = side * ex;
    const hiU = cx - 0.013;
    const br = (dy: number, ang: number, bone: BoneName) => decal(brow(cx + side * 0.004, 0.098 + dy, 0.05, 0.013, side * ang), bone, browCol, 0.0024);
    decal(oval(cx, 0, 0.037, 0.057), 'eyeOpen', EYE_DARK, 0.002);
    decal(oval(hiU, 0.02, 0.015, 0.015, 6), 'eyeOpen', EYE_HI, 0.0036);
    br(0, -3, 'eyeOpen');
    decal(arc(cx, 0.026, 0.039, 0.013, 205, 335), 'eyeClosed', EYE_DARK, 0.002);
    br(-0.008, -2, 'eyeClosed');
    decal(arc(cx, -0.026, 0.037, 0.015, 22, 158), 'eyeHappy', EYE_DARK, 0.002);
    br(0.012, 8, 'eyeHappy');
    decal(oval(cx, 0.006, 0.043, 0.068), 'eyeWide', EYE_DARK, 0.002);
    decal(oval(hiU - 0.002, 0.03, 0.02, 0.02, 6), 'eyeWide', EYE_HI, 0.0036);
    decal(oval(cx + 0.014, -0.022, 0.009, 0.009, 5), 'eyeWide', EYE_HI, 0.0036);
    br(0.026, 0, 'eyeWide');
    decal(oval(cx, 0, 0.038, 0.057), 'eyeWet', EYE_DARK, 0.002);
    decal(oval(hiU, 0.02, 0.015, 0.015, 6), 'eyeWet', EYE_HI, 0.0036);
    decal(oval(cx + 0.013, -0.02, 0.011, 0.011, 5), 'eyeWet', EYE_HI, 0.0036);
    decal(arc(cx, 0.008, 0.046, 0.011, 212, 328, 4), 'eyeWet', SHEEN, 0.003);
    decal(tear(cx + side * 0.024, -0.088, 0.014), 'eyeWet', TEAR, 0.003);
    br(0.008, -18, 'eyeWet');
    if (def.cheeks) decal(oval(side * (ex + 0.055), -0.072, 0.036, 0.021, 8), 'head', mixHex(P.skin, BLUSH, 0.45), 0.0015);
  }

  // ── signature prop on the prop bone (right hand), built in items.ts ──
  const grip = (rot: [number, number, number], off: [number, number, number] = [0, 0, 0]) => (g: BufferGeometry) =>
    place(g, { rot, pos: [HR.x + off[0], HR.y + off[1], HR.z + off[2]] });
  switch (def.prop) {
    case 'hoe': addPieces(hoe(), 'prop', grip([-30, 0, 0])); break;
    case 'wateringCan': addPieces(wateringCan(P.propB, P.propA), 'prop', grip([0, 0, 0], [0.02, -0.03, 0.05])); break;
    case 'smoker': addPieces(smoker(P.propA, P.propB), 'prop', grip([0, 0, 0], [0, 0, 0.035])); break;
    case 'sketchboard': addPieces(sketchboard(P.propA, P.propB), 'prop', grip([0, 86, 4], [-0.04, -0.12, 0.06])); break;
    case 'ruler': addPieces(ruler(P.propA), 'prop', grip([0, 0, 0])); break;
    case 'lanternPole': {
      const lp = lanternPole(P.propA, P.propB);
      addPieces(lp.pieces, 'prop', grip([0, 0, 0], [0, 0, 0.02]));
      sockets.lantern = { bone: 'prop', pos: new Vector3(HR.x + lp.hook[0], HR.y + lp.hook[1], HR.z + 0.02 + lp.hook[2]) };
      break;
    }
  }

  const geometry = mergeParts(parts);
  const out: BuiltCharacter = {
    def, geometry, bonePos, parents, head, sockets,
    triangles: tris(geometry),
    height: geometry.boundingBox!.max.y,
  };
  cache.set(ck, out);
  return out;
}

/** Triangles that belong to the eye-variant bones (only one variant shows; all are drawn). */
export function faceTriangleShare(c: BuiltCharacter): number {
  const si = c.geometry.getAttribute('skinIndex');
  const idx = c.geometry.index!;
  let n = 0;
  for (let i = 0; i < idx.count; i += 3) if (si.getX(idx.getX(i)) >= B.eyeOpen) n++;
  return n;
}

/** Triangles of the eye variants that are hidden in the default (open) state. */
export function hiddenEyeTriangles(c: BuiltCharacter): number {
  const si = c.geometry.getAttribute('skinIndex');
  const idx = c.geometry.index!;
  let n = 0;
  for (let i = 0; i < idx.count; i += 3) if (si.getX(idx.getX(i)) > B.eyeOpen) n++;
  return n;
}
