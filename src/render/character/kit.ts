/**
 * Procedural rigid-part chibi kit (ART_DIRECTION §6). One def → one merged, indexed BufferGeometry
 * where every vertex is weighted 1.0 to its part's bone, plus the bind-pose bone layout.
 * Result: one SkinnedMesh, one draw call per character, 14 bones (≤16 budget).
 */
import { BufferGeometry, Color, Shape, Vector3 } from 'three';
import type { CharacterDef } from './defs';
import { B, BONES, type BoneName } from './expressions';
import {
  arcBand, box, capsule, cylinder, dome, ellipsoid, faceDecal, type HeadFrame, lathe, merge, ovalShape, paint,
  place, rbox, tearShape, torus, triangleCount,
} from './geo';

export const PARENT: Record<BoneName, BoneName | null> = {
  root: null, hips: 'root', spine: 'hips', head: 'spine', armL: 'spine', armR: 'spine',
  legL: 'hips', legR: 'hips', prop: 'armR',
  eyeOpen: 'head', eyeClosed: 'head', eyeHappy: 'head', eyeWide: 'head', eyeWet: 'head',
};

export interface BuiltCharacter {
  def: CharacterDef;
  geometry: BufferGeometry;
  /** Bind-pose bone positions in model space, indexed like BONES. */
  bonePos: Vector3[];
  triangles: number;
  height: number;
  head: HeadFrame;
}

const EYE_DARK = '#2e2433';
const EYE_HI = '#f6efe0';
const SHEEN = '#cfe4ee';
const TEAR = '#c3e2f0';
const BLUSH = '#e8837a';
const PENCIL = '#e0b84a';
const ERASER = '#d98c8c';

const mixHex = (a: string, b: string, t: number) => '#' + new Color(a).lerp(new Color(b), t).getHexString();

function browShape(cx: number, cy: number, len: number, thick: number, angDeg: number): Shape {
  const a = (angDeg * Math.PI) / 180;
  const dx = (Math.cos(a) * len) / 2;
  const dy = (Math.sin(a) * len) / 2;
  const nx = (-Math.sin(a) * thick) / 2;
  const ny = (Math.cos(a) * thick) / 2;
  const s = new Shape();
  s.moveTo(cx - dx - nx, cy - dy - ny);
  s.lineTo(cx + dx - nx, cy + dy - ny);
  s.lineTo(cx + dx + nx, cy + dy + ny);
  s.lineTo(cx - dx + nx, cy - dy + ny);
  return s;
}

const cache = new Map<string, BuiltCharacter>();

export function buildCharacter(def: CharacterDef): BuiltCharacter {
  const hit = cache.get(def.id);
  if (hit) return hit;
  const P = def.palette;
  const w = def.girth;
  const parts: BufferGeometry[] = [];
  const add = (g: BufferGeometry, bone: BoneName, color: string, unlit = 0, ao?: number) =>
    parts.push(paint(g, { bone: B[bone], color, unlit, ...(ao === undefined ? {} : { ao }) }));

  // ── layout ──
  const footH = 0.05;
  const legLen = 0.19 * def.legScale;
  const hipY = footH + legLen;
  const torsoH = 0.34 * def.torsoScale;
  const neckY = hipY + torsoH;
  const waistY = hipY + 0.05;
  const kneeY = footH + legLen * 0.5;
  const bw = 0.15 * w;
  const shoulderX = bw + 0.012;
  const shoulderY = neckY - 0.06;
  const armLen = Math.max(0.17, (shoulderY - hipY) * 0.92);
  const armOut = 7; // degrees, bind-pose splay of the arm geometry
  const armR = 0.044 + 0.006 * (w - 1);
  const legX = 0.055 + 0.03 * w;
  const [hrx, hry, hrz] = def.head;
  const head: HeadFrame = { center: new Vector3(0, neckY + hry * 0.86, 0.012), radii: new Vector3(hrx, hry, hrz) };
  const hc = head.center;
  const handOff = Math.sin((armOut * Math.PI) / 180) * armLen;
  const hand = (side: 1 | -1) => new Vector3(side * (shoulderX + handOff), shoulderY - armLen * Math.cos((armOut * Math.PI) / 180), 0.01);
  const HR = hand(-1);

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

  // ── legs + feet ──
  const legRad = 0.046 * (0.82 + 0.18 * w);
  const footScale = 0.86 + 0.14 * w;
  for (const side of [1, -1] as const) {
    const bone = side === 1 ? 'legL' : 'legR';
    add(capsule(legRad, Math.max(0.02, legLen - 0.02), { pos: [side * legX, footH + legLen / 2 + 0.01, 0] }, 6, 2), bone, P.legs);
    add(ellipsoid(0.064 * footScale, 0.05, 0.094, 7, 4, { pos: [side * legX, footH - 0.004, 0.028] }), bone, P.shoe, 0, 0.35);
  }

  // ── arms + hands ──
  const forearmSkin = def.outfit === 'apron';
  const sleeveR = def.outfit === 'jumper' ? armR + 0.012 : def.outfit === 'smock' ? armR + 0.01 : armR;
  for (const side of [1, -1] as const) {
    const bone = side === 1 ? 'armL' : 'armR';
    const sh: [number, number, number] = [side * shoulderX, shoulderY, 0];
    const mid = (f: number): [number, number, number] => [
      sh[0] + side * Math.sin((armOut * Math.PI) / 180) * armLen * f,
      sh[1] - Math.cos((armOut * Math.PI) / 180) * armLen * f,
      0.005,
    ];
    const rotZ = side * armOut;
    if (forearmSkin) {
      add(capsule(sleeveR + 0.006, armLen * 0.42, { pos: mid(0.24), rot: [0, 0, rotZ] }, 8, 2), bone, P.main);
      add(capsule(armR * 0.86, armLen * 0.46, { pos: mid(0.66), rot: [0, 0, rotZ] }, 7, 2), bone, P.skin);
    } else {
      add(capsule(sleeveR, armLen * 0.8, { pos: mid(0.47), rot: [0, 0, rotZ] }, 8, 2), bone, P.main);
    }
    const h = hand(side);
    const glove = def.outfit === 'smock';
    const handR = def.outfit === 'jumper' ? 0.04 : 0.05;
    add(ellipsoid(handR, handR * 1.05, handR, 6, 4, { pos: [h.x, h.y + (def.outfit === 'jumper' ? 0.012 : 0), h.z] }), bone, glove ? P.second : P.skin);
    if (def.outfit === 'jumper') add(torus(sleeveR * 0.92, 0.014, { pos: mid(0.9), rot: [90, 0, rotZ] }, 4, 10), bone, P.second);
  }

  // ── torso (lower on hips, upper on spine) ──
  const upperStd = (r0: number, rMid: number, rTop: number): [number, number][] => [
    [r0, waistY - 0.02], [rMid, (waistY + neckY) / 2], [rTop, neckY - 0.035], [0.075, neckY + 0.002], [0.001, neckY + 0.012],
  ];
  switch (def.outfit) {
    case 'coat': {
      add(lathe([[0.19 * w, kneeY], [0.172 * w, hipY], [0.152 * w, waistY + 0.05]], 12), 'hips', P.main);
      add(lathe(upperStd(0.153 * w, 0.156 * w, 0.128 * w), 12), 'spine', P.main);
      add(torus(0.154 * w, 0.016, { pos: [0, waistY + 0.02, 0], rot: [90, 0, 0] }, 3, 12), 'spine', P.accent);
      break;
    }
    case 'shawlDress': {
      const skirt: [number, number][] = [[0.215 * w, footH + 0.02], [0.2 * w, kneeY], [0.165 * w, hipY], [0.14 * w, waistY + 0.05]];
      add(lathe(skirt, 12), 'hips', P.main);
      add(lathe(upperStd(0.142 * w, 0.148 * w, 0.122 * w), 12), 'spine', P.main);
      const skirtR = (y: number) => {
        for (let i = 1; i < skirt.length; i++) {
          const [r1, y1] = skirt[i]!;
          const [r0, y0] = skirt[i - 1]!;
          if (y <= y1) return r0 + ((r1 - r0) * (y - y0)) / (y1 - y0);
        }
        return skirt[skirt.length - 1]![0];
      };
      const apron: [number, number][] = [];
      for (let i = 0; i <= 3; i++) {
        const y = footH + 0.05 + ((hipY + 0.05 - footH - 0.05) * i) / 3;
        apron.push([skirtR(y) + 0.007, y]);
      }
      add(lathe(apron, 10, {}, -0.8, 1.6), 'hips', P.accent);
      // triangle shawl: a wide cone over the shoulders with a point at the back
      add(lathe([[0.18 * w + 0.05, shoulderY - 0.15], [0.16 * w + 0.045, shoulderY - 0.1], [0.135 * w + 0.03, shoulderY - 0.01], [0.09, neckY + 0.005], [0.06, neckY + 0.02]], 12), 'spine', P.second);
      add(place(ellipsoid(0.07, 0.11, 0.03, 8, 5), { pos: [0, shoulderY - 0.17, -(0.15 * w + 0.03)], rot: [-12, 0, 45], scale: [1, 1, 1] }), 'spine', P.second);
      add(ellipsoid(0.03, 0.03, 0.025, 8, 5, { pos: [0, shoulderY - 0.07, 0.145 * w + 0.05] }), 'spine', P.accent);
      break;
    }
    case 'oilskin': {
      add(lathe([[0.2 * w, footH + 0.06], [0.19 * w, kneeY], [0.168 * w, hipY], [0.15 * w, waistY + 0.05]], 12), 'hips', P.main);
      add(lathe(upperStd(0.152 * w, 0.158 * w, 0.13 * w), 12), 'spine', P.main);
      add(torus(0.085, 0.034, { pos: [0, neckY - 0.01, 0], rot: [90, 0, 0] }, 5, 12), 'spine', P.second);
      for (let i = 0; i < 3; i++) {
        const y = waistY + 0.03 + i * ((neckY - waistY - 0.08) / 2);
        add(ellipsoid(0.014, 0.014, 0.01, 6, 4, { pos: [0, y, 0.158 * w + 0.004] }), 'spine', P.second);
      }
      break;
    }
    case 'smock': {
      add(lathe([[0.17 * w, kneeY + 0.04], [0.188 * w, hipY], [0.168 * w, waistY + 0.05]], 12), 'hips', P.main);
      add(lathe([[0.17 * w, waistY - 0.02], [0.18 * w, waistY + 0.06], [0.172 * w, (waistY + neckY) / 2 + 0.04], [0.14 * w, neckY - 0.035], [0.075, neckY + 0.002], [0.001, neckY + 0.012]], 12), 'spine', P.main);
      add(torus(0.186 * w, 0.011, { pos: [0, hipY + 0.005, 0], rot: [90, 0, 0] }, 4, 12), 'hips', P.second);
      add(torus(0.177 * w, 0.011, { pos: [0, (waistY + neckY) / 2 + 0.02, 0], rot: [90, 0, 0] }, 4, 12), 'spine', P.second);
      break;
    }
    case 'jumper': {
      add(lathe([[0.2 * w + 0.035, hipY - 0.075], [0.198 * w + 0.035, hipY], [0.18 * w + 0.025, waistY + 0.05]], 12), 'hips', P.main);
      add(torus(0.2 * w + 0.035, 0.016, { pos: [0, hipY - 0.07, 0], rot: [90, 0, 0] }, 4, 12), 'hips', P.second);
      add(lathe(upperStd(0.18 * w + 0.025, 0.18 * w + 0.025, 0.15 * w + 0.015), 12), 'spine', P.main);
      add(torus(0.075, 0.022, { pos: [0, neckY - 0.005, 0], rot: [90, 0, 0] }, 4, 12), 'spine', P.second);
      break;
    }
    case 'apron': {
      add(rbox(0.38 * w * 0.78, 0.13, 0.28, 0.06, { pos: [0, hipY + 0.02, 0] }), 'hips', P.second);
      add(rbox(0.3 * w, torsoH - 0.01, 0.27, 0.085, { pos: [0, waistY + (torsoH - 0.06) / 2, 0] }), 'spine', P.main);
      add(rbox(0.26 * w, torsoH * 0.55, 0.02, 0.008, { pos: [0, waistY + torsoH * 0.28, 0.137] }), 'spine', P.accent);
      add(rbox(0.25 * w, 0.17, 0.02, 0.008, { pos: [0, hipY - 0.02, 0.15] }), 'hips', P.accent);
      add(box(0.11, 0.06, 0.012, { pos: [0.04, hipY - 0.03, 0.163] }), 'hips', mixHex(P.accent, '#5b4030', 0.35));
      // hammer looped at the left hip
      add(cylinder(0.012, 0.012, 0.17, { pos: [0.15 * w + 0.03, hipY - 0.02, 0.06], rot: [8, 0, 0] }, 6), 'hips', P.propB);
      add(box(0.035, 0.03, 0.09, { pos: [0.15 * w + 0.03, hipY + 0.07, 0.06] }), 'hips', '#7d8487');
      break;
    }
  }

  // ── player extras: scarf + satchel ──
  if (def.scarf) {
    add(torus(0.092, 0.046, { pos: [0, neckY - 0.006, 0.008], rot: [90, 0, 0] }, 4, 10), 'spine', P.second);
    add(ellipsoid(0.045, 0.04, 0.035, 6, 4, { pos: [0.07, neckY - 0.03, 0.105] }), 'spine', P.second);
  }
  if (def.satchel) {
    add(box(0.06, 0.12, 0.15, { pos: [0.172 * w + 0.03, hipY + 0.02, 0.03] }), 'hips', P.accent);
    add(box(0.012, 0.05, 0.13, { pos: [0.172 * w + 0.062, hipY + 0.05, 0.03] }), 'hips', mixHex(P.accent, '#4a3833', 0.3));
    const strap = place(torus(0.168 * w, 0.011, {}, 3, 12), { rot: [90, 0, 0], scale: [1.18, 1, 1] });
    add(place(strap, { pos: [0, (shoulderY + waistY) / 2 + 0.01, 0.004], rot: [0, 0, -38] }), 'spine', P.accent);
  }

  // ── head ──
  add(ellipsoid(hrx, hry, hrz, 12, 8, { pos: [hc.x, hc.y, hc.z] }), 'head', P.skin, 0, 0.12);

  // ── hair ──
  const hairCap = (thetaFrac: number, grow: number, tilt: number, up: number) =>
    add(dome(hrx * grow, hry * grow, hrz * grow, Math.PI * thetaFrac, 11, 4, { pos: [0, hc.y + up, hc.z - 0.012], rot: [tilt, 0, 0] }), 'head', P.hair, 0, 0.1);
  const backHair = (drop: number) =>
    add(ellipsoid(hrx * 0.96, hry * 0.62, hrz * 0.6, 8, 5, { pos: [0, hc.y - drop, hc.z - hrz * 0.5] }), 'head', P.hair, 0, 0.1);
  switch (def.hair) {
    case 'mop': {
      hairCap(0.5, 1.075, -26, 0.05);
      backHair(0.03);
      for (const u of [-0.1, 0.0, 0.1]) {
        add(ellipsoid(0.066, 0.042, 0.05, 5, 3, { pos: [u, hc.y + hry * 0.68, hc.z + hrz * 0.68], rot: [34, 0, -u * 120] }), 'head', P.hair, 0, 0.1);
      }
      for (const side of [1, -1]) add(ellipsoid(0.05, 0.085, 0.06, 6, 3, { pos: [side * hrx * 0.93, hc.y - 0.02, hc.z - 0.01] }), 'head', P.hair, 0, 0.1);
      break;
    }
    case 'bunPencil': {
      hairCap(0.5, 1.045, -22, 0.045);
      backHair(0.02);
      const bun: [number, number, number] = [0, hc.y + hry * 0.92 + 0.03, hc.z - hrz * 0.35];
      add(ellipsoid(0.095, 0.085, 0.09, 8, 6, { pos: bun }), 'head', P.hair, 0, 0.1);
      add(cylinder(0.009, 0.009, 0.22, { pos: [bun[0], bun[1] + 0.01, bun[2]], rot: [0, 30, 62] }, 6), 'head', PENCIL);
      add(ellipsoid(0.011, 0.016, 0.011, 6, 4, { pos: [bun[0] + 0.098, bun[1] + 0.062, bun[2] - 0.03] }), 'head', ERASER);
      break;
    }
    case 'bunBrush': {
      hairCap(0.5, 1.045, -22, 0.045);
      backHair(0.02);
      const bun: [number, number, number] = [0.01, hc.y + hry + 0.05, hc.z - 0.05];
      add(ellipsoid(0.1, 0.09, 0.095, 8, 6, { pos: bun }), 'head', P.hair, 0, 0.1);
      add(cylinder(0.009, 0.007, 0.26, { pos: [bun[0] - 0.02, bun[1] + 0.03, bun[2]], rot: [0, 0, -28] }, 6), 'head', P.propA);
      add(ellipsoid(0.017, 0.035, 0.017, 6, 5, { pos: [bun[0] + 0.045, bun[1] + 0.145, bun[2]], rot: [0, 0, -28] }), 'head', P.second);
      for (const side of [1, -1]) add(ellipsoid(0.04, 0.09, 0.05, 8, 5, { pos: [side * hrx * 0.9, hc.y - 0.04, hc.z + 0.03] }), 'head', P.hair, 0, 0.1);
      break;
    }
    case 'short': {
      if (def.hat === 'none') hairCap(0.48, 1.04, -24, 0.04);
      backHair(0.035);
      // under a hat: no cap (it would z-fight the scalp); hair shows only as back and side tufts
      if (def.hat !== 'none') for (const side of [1, -1]) add(ellipsoid(0.045, 0.075, 0.07, 6, 3, { pos: [side * hrx * 0.9, hc.y + 0.01, hc.z - 0.03] }), 'head', P.hair, 0, 0.1);
      break;
    }
    case 'none':
      break;
  }
  if (def.beard) {
    add(ellipsoid(hrx * 0.8, 0.13, 0.12, 8, 6, { pos: [0, hc.y - hry * 0.62, hc.z + hrz * 0.5] }), 'head', P.hair, 0, 0.1);
    add(ellipsoid(0.1, 0.03, 0.05, 6, 4, { pos: [0, hc.y - hry * 0.42, hc.z + hrz * 0.9], rot: [10, 0, 0] }), 'head', P.hair, 0, 0.1);
  }

  // ── hats ──
  const top = hc.y + hry * 0.72;
  switch (def.hat) {
    case 'wideBrim': {
      const brim: [number, number][] = [[0.001, -0.004], [0.35, -0.045], [0.375, -0.04], [0.36, -0.024], [0.001, 0.014]];
      add(lathe(brim, 14, { pos: [0, top, hc.z], rot: [6, 0, 0] }), 'head', P.second, 0, 0.25);
      add(lathe([[0.19, 0], [0.18, 0.11], [0.15, 0.14], [0.001, 0.145]], 12, { pos: [0, top + 0.005, hc.z - 0.005], rot: [6, 0, 0] }), 'head', P.second);
      add(torus(0.186, 0.016, { pos: [0, top + 0.03, hc.z - 0.002], rot: [96, 0, 0] }, 3, 12), 'head', P.accent);
      break;
    }
    case 'beeVeil': {
      const tilt = -30;
      const at: [number, number, number] = [0, top + 0.0, hc.z - 0.035];
      const brim: [number, number][] = [[0.001, -0.004], [0.29, -0.028], [0.31, -0.024], [0.295, -0.01], [0.001, 0.012]];
      add(lathe(brim, 12, { pos: at, rot: [tilt, 0, 0] }), 'head', P.accent, 0, 0.25);
      add(lathe([[0.175, 0], [0.176, 0.06], [0.155, 0.13], [0.09, 0.175], [0.001, 0.185]], 12, { pos: at, rot: [tilt, 0, 0] }), 'head', P.accent);
      add(torus(0.177, 0.014, { pos: [at[0], at[1] + 0.017, at[2] + 0.01], rot: [90 + tilt, 0, 0] }, 3, 12), 'head', P.second);
      // veil pushed back: drapes from the brim round the sides and back to the shoulders (two layers so it reads from any side)
      const veil: [number, number][] = [[0.34, -0.24], [0.315, -0.12], [0.295, -0.02]];
      const veilIn = veil.map(([r, y]) => [r - 0.01, y] as [number, number]).reverse();
      add(lathe(veil, 10, { pos: at, rot: [tilt, 0, 0] }, Math.PI * 0.62, Math.PI * 0.76), 'head', '#d9d5cb', 0, 0.1);
      add(lathe(veilIn, 10, { pos: at, rot: [tilt, 0, 0] }, Math.PI * 0.62, Math.PI * 0.76), 'head', '#bdb8ad', 0, 0.1);
      break;
    }
    case 'flatCap': {
      add(ellipsoid(hrx * 1.03, 0.06, hrz * 1.1, 12, 5, { pos: [0, top + 0.03, hc.z + 0.02], rot: [12, 0, 0] }), 'head', P.accent, 0, 0.3);
      add(ellipsoid(0.14, 0.016, 0.09, 9, 3, { pos: [0, top - 0.005, hc.z + hrz * 0.98], rot: [16, 0, 0] }), 'head', mixHex(P.accent, '#4a3833', 0.3), 0, 0.3);
      add(ellipsoid(0.018, 0.01, 0.018, 5, 3, { pos: [0, top + 0.09, hc.z + 0.03] }), 'head', mixHex(P.accent, '#4a3833', 0.3));
      break;
    }
    case 'none':
      break;
  }

  // ── face decals (sized for the 40° camera: eyes on the head's equator, ≥6 px tall at zoom 12) ──
  const ex = 0.094 * (hrx / 0.25);
  const ev = 0.0;
  const decal = (s: Shape, bone: BoneName, color: string, off: number, unlit = 0.85) => add(faceDecal(s, head, off), bone, color, unlit, 0);
  const browCol = mixHex(P.hair, EYE_DARK, def.hair === 'none' ? 0.6 : 0.4);
  for (const side of [1, -1] as const) {
    const cx = side * ex;
    const hiU = cx - 0.013; // highlights sit upper-left on both eyes (one light)
    const brow = (dy: number, ang: number, bone: BoneName) => decal(browShape(cx + side * 0.004, ev + 0.098 + dy, 0.05, 0.013, side * ang), bone, browCol, 0.0024);
    // open
    decal(ovalShape(cx, ev, 0.037, 0.057), 'eyeOpen', EYE_DARK, 0.002);
    decal(ovalShape(hiU, ev + 0.02, 0.015, 0.015), 'eyeOpen', EYE_HI, 0.0036, 1);
    brow(0, -3, 'eyeOpen');
    // closed: a relaxed downward curve
    decal(arcBand(cx, ev + 0.026, 0.039, 0.013, 205, 335), 'eyeClosed', EYE_DARK, 0.002);
    brow(-0.008, -2, 'eyeClosed');
    // happy arc
    decal(arcBand(cx, ev - 0.026, 0.037, 0.015, 22, 158), 'eyeHappy', EYE_DARK, 0.002);
    brow(0.012, 8, 'eyeHappy');
    // wide
    decal(ovalShape(cx, ev + 0.006, 0.043, 0.068), 'eyeWide', EYE_DARK, 0.002);
    decal(ovalShape(hiU - 0.002, ev + 0.03, 0.02, 0.02), 'eyeWide', EYE_HI, 0.0036, 1);
    decal(ovalShape(cx + 0.014, ev - 0.022, 0.009, 0.009), 'eyeWide', EYE_HI, 0.0036, 1);
    brow(0.026, 0, 'eyeWide');
    // wet: open eyes + doubled highlight + lower-lid sheen + one tear + sad brows
    decal(ovalShape(cx, ev, 0.038, 0.057), 'eyeWet', EYE_DARK, 0.002);
    decal(ovalShape(hiU, ev + 0.02, 0.015, 0.015), 'eyeWet', EYE_HI, 0.0036, 1);
    decal(ovalShape(cx + 0.013, ev - 0.02, 0.011, 0.011), 'eyeWet', EYE_HI, 0.0036, 1);
    decal(arcBand(cx, ev + 0.008, 0.046, 0.011, 212, 328), 'eyeWet', SHEEN, 0.003, 1);
    decal(tearShape(cx + side * 0.024, ev - 0.088, 0.014), 'eyeWet', TEAR, 0.003, 0.9);
    brow(0.008, -18, 'eyeWet');
    // cheeks (always on)
    if (def.cheeks) decal(ovalShape(side * (ex + 0.055), ev - 0.072, 0.036, 0.021), 'head', mixHex(P.skin, BLUSH, 0.45), 0.0015, 0.3);
  }

  // ── signature prop (prop bone = right hand) ──
  const H = HR;
  const at = (dx: number, dy: number, dz: number): [number, number, number] => [H.x + dx, H.y + dy, H.z + dz];
  switch (def.prop) {
    case 'hoe': {
      const dir = new Vector3(0, -0.87, 0.5);
      const c0 = H.clone().addScaledVector(dir, 0.28);
      const tip = H.clone().addScaledVector(dir, 0.68);
      add(cylinder(0.016, 0.016, 0.82, { pos: [c0.x, c0.y, c0.z], rot: [150, 0, 0] }, 6), 'prop', P.propA);
      const perp = new Vector3(0, -0.5, -0.87);
      const b = tip.clone().addScaledVector(perp, 0.05);
      add(box(0.16, 0.12, 0.022, { pos: [b.x, b.y, b.z], rot: [-120, 0, 0] }), 'prop', P.propB);
      break;
    }
    case 'wateringCan': {
      add(cylinder(0.068, 0.074, 0.12, { pos: at(0, -0.1, 0.03) }, 12), 'prop', P.propA);
      add(torus(0.045, 0.011, { pos: at(0, -0.035, 0.03), rot: [0, 90, 0] }, 4, 8, Math.PI), 'prop', P.propA);
      add(cylinder(0.011, 0.016, 0.15, { pos: at(0, -0.09, 0.14), rot: [55, 0, 0] }, 6), 'prop', P.propA);
      add(cylinder(0.028, 0.012, 0.03, { pos: at(0, -0.04, 0.2), rot: [55, 0, 0] }, 8), 'prop', P.propA);
      add(ellipsoid(0.026, 0.03, 0.01, 6, 4, { pos: at(-0.07, -0.1, 0.03), rot: [0, -90, 0] }), 'prop', P.propB, 0.3);
      break;
    }
    case 'lanternPole': {
      add(cylinder(0.021, 0.024, 1.9, { pos: at(0, 0.67, 0.02) }, 6), 'prop', P.propA);
      add(cylinder(0.014, 0.014, 0.2, { pos: at(0, 1.6, 0.11), rot: [90, 0, 0] }, 5), 'prop', P.propA);
      add(box(0.008, 0.07, 0.008, { pos: at(0, 1.56, 0.2) }), 'prop', P.propB);
      add(cylinder(0.064, 0.064, 0.14, { pos: at(0, 1.44, 0.2) }, 6), 'prop', '#e3d8bd');
      add(cylinder(0.014, 0.078, 0.06, { pos: at(0, 1.54, 0.2) }, 6), 'prop', P.propB);
      add(cylinder(0.078, 0.078, 0.022, { pos: at(0, 1.36, 0.2) }, 6), 'prop', P.propB);
      break;
    }
    case 'smoker': {
      add(cylinder(0.046, 0.046, 0.13, { pos: at(0, -0.11, 0.035) }, 10), 'prop', P.propA);
      add(cylinder(0.02, 0.046, 0.05, { pos: at(0, -0.02, 0.035) }, 10), 'prop', P.propA);
      add(cylinder(0.008, 0.016, 0.06, { pos: at(0, 0.02, 0.06), rot: [50, 0, 0] }, 6), 'prop', P.propA);
      add(box(0.05, 0.1, 0.06, { pos: at(0, -0.1, -0.04) }), 'prop', P.propB);
      break;
    }
    case 'sketchboard': {
      add(rbox(0.026, 0.36, 0.44, 0.012, { pos: at(-0.03, -0.12, 0.06), rot: [0, 0, 4] }), 'prop', P.propA);
      add(box(0.006, 0.31, 0.39, { pos: at(-0.046, -0.12, 0.06), rot: [0, 0, 4] }), 'prop', P.propB, 0.2);
      break;
    }
    case 'ruler': {
      const seg = (y: number, z: number, rx: number) => add(box(0.014, 0.2, 0.034, { pos: at(0, y, z), rot: [rx, 0, 0] }), 'prop', P.propA);
      seg(-0.07, 0.07, -55);
      seg(-0.16, 0.08, 55);
      seg(-0.25, 0.09, -55);
      break;
    }
  }

  const geometry = merge(parts);
  geometry.computeBoundingBox();
  const out: BuiltCharacter = {
    def, geometry, bonePos,
    triangles: triangleCount(geometry),
    height: geometry.boundingBox!.max.y,
    head,
  };
  cache.set(def.id, out);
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
