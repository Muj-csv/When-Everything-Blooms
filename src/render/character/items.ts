/**
 * Code-built held items and the 0.3 items no pack contains (D-037: code builds only what packs lack):
 * hoe, watering can, smoker, sketchboard, folding ruler, lantern pole (the lantern itself is the pack's),
 * Turnip, Moonbean, their seeds, and the weather jar. Same silhouette-first method as the characters.
 *
 * Every item is built in its own frame: origin = the grip (or the base for crops/jars), +Y up, +Z
 * toward the viewer. A Piece list is turned into skinned parts by the kit (prop bone) or static
 * parts by the icon renderer, so the 3D prop and its 2D sprite are the same model.
 */
import type { BufferGeometry } from 'three';
import { disc, ellipsePts, extrude, flat, lathe, mirrorX, place, type Pt, wrapY } from './shapes';

export interface Piece { g: BufferGeometry; token: string; ink?: number; unlit?: number; crease?: number }

/** Item tokens (ART_DIRECTION §7, §9). glow.wonder is the one colour that means magic. */
export const ITEM_TOKENS = {
  wood: '#a8754a', woodDark: '#6e4a33', metal: '#8d9493', leafWarm: '#6f9e48', leafDeep: '#4f7a3a',
  turnipWhite: '#efe6d6', turnipViolet: '#9a6fb0', moonleaf: '#a9b4c8', moonpod: '#7b7fb6', wonder: '#c8f0e0',
  glass: '#cfe3e6', glassShade: '#9fc2c8', cork: '#b88a58', twine: '#d9c29a', rime: '#eef1f4', ice: '#a9d4dc',
  kraft: '#cdb68a', paper: '#f1e9da', ink: '#5b4a5c', soil: '#7a5236',
} as const;
const T = ITEM_TOKENS;

// ── tools / character props ──
export function hoe(): Piece[] {
  const handle = lathe([[0.017, -0.7], [0.017, 0.12], [0.012, 0.15], [0.001, 0.152]], 4);
  const bladeHalf: Pt[] = [[0, 0.035], [0.085, 0.035], [0.1, 0.0], [0.096, -0.085, 's'], [0, -0.09]];
  const blade = place(extrude(mirrorX(bladeHalf), { depth: 0.014, bevel: 0.006, smoothIt: 0 }), { rot: [-62, 0, 0], pos: [0, -0.69, 0.05] });
  const collar = lathe([[0.024, -0.66, 's'], [0.024, -0.6, 's'], [0.001, -0.598]], 5);
  return [{ g: handle, token: T.wood }, { g: blade, token: T.metal }, { g: collar, token: T.woodDark }];
}

export function wateringCan(sprout = '#8db35a', body = '#7f9fa6'): Piece[] {
  const can = lathe([[0.001, -0.17], [0.07, -0.17, 's'], [0.075, -0.1], [0.068, -0.05, 's'], [0.05, -0.035], [0.001, -0.03]], 8);
  const spout = place(lathe([[0.016, 0], [0.01, 0.17], [0.03, 0.2, 's'], [0.001, 0.205]], 6), { rot: [55, 0, 0], pos: [0, -0.15, 0.05] });
  const handleOut: Pt[] = [[-0.05, -0.04], [-0.045, 0.02], [0, 0.05], [0.045, 0.02], [0.05, -0.04], [0.032, -0.04], [0.03, 0.006], [0, 0.03], [-0.03, 0.006], [-0.032, -0.04]];
  const handle = place(extrude(handleOut, { depth: 0.016, bevel: 0.005, smoothIt: 0 }), { rot: [0, 90, 0], pos: [0, -0.04, 0] });
  const mark = place(flat([[0, -0.02], [0.018, 0.0], [0.006, 0.006], [0.0, 0.03, 's'], [-0.006, 0.006], [-0.018, 0.0]]), { rot: [0, -90, 0], pos: [-0.0745, -0.1, 0] });
  return [{ g: can, token: body }, { g: spout, token: body }, { g: handle, token: body }, { g: mark, token: sprout, ink: 0, unlit: 1 }];
}

export function smoker(can = '#a99c8c', bellows = '#7a5a3e'): Piece[] {
  const body = lathe([[0.001, -0.2], [0.048, -0.2, 's'], [0.05, -0.09], [0.05, -0.07, 's'], [0.022, -0.02], [0.012, 0.03, 's'], [0.001, 0.032]], 9);
  const bOut: Pt[] = [[-0.03, -0.19], [0.03, -0.19], [0.035, -0.09, 's'], [0.0, -0.06, 's'], [-0.035, -0.09, 's']];
  const bel = place(extrude(bOut, { depth: 0.05, bevel: 0.008, smoothIt: 0 }), { pos: [0, 0, -0.075] });
  return [{ g: body, token: can }, { g: bel, token: bellows }];
}

export function sketchboard(board = '#c9b08a', paper = '#efe8d8'): Piece[] {
  const half: Pt[] = [[0, 0.21], [0.16, 0.21, 's'], [0.17, 0.2], [0.17, -0.19], [0.16, -0.2, 's'], [0, -0.2]];
  const b = extrude(mirrorX(half), { depth: 0.018, bevel: 0.008, smoothIt: 0 });
  const sheet = place(flat(mirrorX([[0, 0.18], [0.14, 0.18], [0.14, -0.16], [0, -0.16]])), { pos: [0, 0.005, 0.0181] });
  const sky = place(flat([[-0.12, 0.15], [0.12, 0.15], [0.12, 0.02], [-0.12, -0.02]]), { pos: [0, 0.0, 0.0185] });
  return [{ g: b, token: board }, { g: sheet, token: paper, ink: 0 }, { g: sky, token: '#c9bfdc', ink: 0, unlit: 1 }];
}

export function ruler(col = '#d9a84a'): Piece[] {
  const seg = (y: number, rx: number) => place(extrude([[-0.017, -0.1, 's'], [0.017, -0.1, 's'], [0.017, 0.1, 's'], [-0.017, 0.1, 's']], { depth: 0.01, bevel: 0.004, smoothIt: 0 }), { rot: [rx, 90, 0], pos: [0, y, 0.07] });
  return [{ g: seg(-0.07, -50), token: col }, { g: seg(-0.19, 50), token: col }, { g: seg(-0.31, -50), token: col }];
}

/** Corwin's long pole, with a hook at the top. The lantern that hangs there is the pack model (D-037). */
export function lanternPole(wood = '#6e4a33', metal = '#b99a5a'): { pieces: Piece[]; hook: [number, number, number] } {
  const pole = lathe([[0.024, -0.3], [0.022, 1.52, 's'], [0.016, 1.56], [0.001, 1.57]], 6);
  const hookOut: Pt[] = [[-0.012, 0], [0.012, 0], [0.012, 0.1], [0.11, 0.1, 's'], [0.11, 0.04, 's'], [0.09, 0.04], [0.09, 0.078], [-0.012, 0.078]];
  const hook = place(extrude(hookOut, { depth: 0.014, bevel: 0.004, smoothIt: 0 }), { rot: [0, -90, 0], pos: [0, 1.46, 0.01] });
  return { pieces: [{ g: pole, token: wood }, { g: hook, token: metal }], hook: [0, 1.5, 0.11] };
}

// ── crops (ART_DIRECTION §7, GAME_DESIGN §6: the ready stage) ──
export function turnip(): Piece[] {
  const bottom = lathe([[0.001, -0.115, 's'], [0.016, -0.085], [0.055, -0.045], [0.083, -0.005], [0.086, 0.012, 's']], 12);
  const top = lathe([[0.086, 0.012, 's'], [0.078, 0.045], [0.05, 0.07], [0.02, 0.08], [0.001, 0.082]], 12);
  const leafHalf: Pt[] = [[0, 0], [0.028, 0.03], [0.045, 0.09], [0.036, 0.15], [0, 0.2, 's']];
  const leaf = (yaw: number, tilt: number, s: number) => place(extrude(mirrorX(leafHalf), { depth: 0.012, bevel: 0.006, smoothIt: 1 }), { scale: s, rot: [tilt, yaw, 0], pos: [0, 0.07, 0] });
  const pieces: Piece[] = [
    { g: bottom, token: T.turnipWhite }, { g: top, token: T.turnipViolet },
    { g: leaf(0, -14, 1), token: T.leafWarm }, { g: leaf(120, -24, 0.88), token: T.leafDeep }, { g: leaf(-120, -24, 0.9), token: T.leafWarm },
  ];
  return pieces;
}

export function turnipSeeds(): Piece[] {
  const packet: Pt[] = [[-0.075, -0.1, 's'], [0.075, -0.1, 's'], [0.075, 0.07], [0.06, 0.085, 's'], [0.045, 0.07, 's'], [0.03, 0.085, 's'], [0.015, 0.07, 's'], [0, 0.085, 's'], [-0.015, 0.07, 's'], [-0.03, 0.085, 's'], [-0.045, 0.07, 's'], [-0.06, 0.085, 's'], [-0.075, 0.07]];
  const p = extrude(packet, { depth: 0.012, bevel: 0.004, smoothIt: 0 });
  const bulb = place(disc(0.036, 0.034, 10), { pos: [0, -0.03, 0.0101] });
  const shoulder = place(flat([[-0.034, -0.02], [0.034, -0.02], [0.028, 0.0], [0, 0.008], [-0.028, 0.0]]), { pos: [0, -0.02, 0.0103] });
  const lf = place(flat([[0, 0], [0.018, 0.03], [0, 0.06, 's'], [-0.018, 0.03]]), { pos: [0, 0.0, 0.0102] });
  return [
    { g: p, token: T.kraft }, { g: bulb, token: T.turnipWhite, ink: 0, unlit: 1 },
    { g: shoulder, token: T.turnipViolet, ink: 0, unlit: 1 }, { g: lf, token: T.leafWarm, ink: 0, unlit: 1 },
  ];
}

export function moonbean(): Piece[] {
  // one silver-lilac pod, split along its face: a dark slit with pale luminous beans (glow.wonder, unlit)
  const pod: Pt[] = [[-0.16, 0.012, 's'], [-0.1, 0.048], [-0.02, 0.064], [0.06, 0.058], [0.13, 0.032], [0.17, -0.004, 's'], [0.12, -0.034], [0.05, -0.05], [-0.03, -0.05], [-0.11, -0.032]];
  const body = extrude(pod, { depth: 0.06, bevel: 0.012, smoothIt: 1 });
  const slit: Pt[] = [[-0.12, 0.008, 's'], [-0.05, 0.034], [0.05, 0.032], [0.13, 0.002, 's'], [0.05, -0.02], [-0.05, -0.018]];
  const gap = place(flat(slit), { scale: [1, 1.25, 1], pos: [0, 0, 0.0435] });
  const beans: Piece[] = [-0.07, 0.0, 0.07].map((x) => ({
    g: place(lathe([[0.001, -0.026], [0.02, -0.016], [0.024, 0.004], [0.014, 0.022], [0.001, 0.026]], 8), { rot: [0, 0, 90], scale: [1, 1, 0.8], pos: [x, 0.006, 0.042] }),
    token: T.wonder, unlit: 1,
  }));
  const stem = place(extrude([[0, 0], [0.02, 0.0], [0.035, 0.05], [0.02, 0.085, 's'], [0.012, 0.05]], { depth: 0.014, bevel: 0.004, smoothIt: 1 }), { pos: [-0.175, 0.0, 0] });
  const leafHalf: Pt[] = [[0, 0], [0.025, 0.03], [0.03, 0.07], [0, 0.11, 's']];
  const leaf = place(extrude(mirrorX(leafHalf), { depth: 0.012, bevel: 0.005, smoothIt: 1 }), { rot: [0, 0, 50], pos: [-0.17, 0.05, -0.01] });
  return [
    { g: body, token: T.moonpod }, { g: gap, token: '#3d2f4a', ink: 0, unlit: 1 }, ...beans,
    { g: stem, token: T.moonpod }, { g: leaf, token: T.moonleaf },
  ];
}

export function moonbeanSeeds(): Piece[] {
  const kidney: Pt[] = [[-0.035, 0.0], [-0.03, 0.02], [-0.012, 0.03], [0.008, 0.024], [0.02, 0.028], [0.035, 0.016], [0.036, -0.008], [0.02, -0.026], [-0.01, -0.028], [-0.03, -0.018]];
  const bean = (x: number, y: number, r: number) => place(extrude(kidney, { depth: 0.032, bevel: 0.01, smoothIt: 2 }), { rot: [0, 0, r], pos: [x, y, 0] });
  const mark = (x: number, y: number, r: number) => place(flat(crescent(0.017)), { rot: [0, 0, r], pos: [x, y, 0.0265] });
  const at: [number, number, number][] = [[-0.04, -0.02, 20], [0.045, -0.025, -30], [0.0, 0.04, 75]];
  return [
    ...at.map(([x, y, r]) => ({ g: bean(x, y, r), token: T.moonpod })),
    ...at.map(([x, y, r]) => ({ g: mark(x, y, r), token: T.wonder, ink: 0, unlit: 1 })),
  ];
}

function crescent(r: number): Pt[] {
  // a thin moon sliver: an arc band from −70° to 70°, sharp at both horns
  const out: Pt[] = [];
  const n = 6;
  for (let i = 0; i <= n; i++) { const a = (-70 + (140 * i) / n) * (Math.PI / 180); out.push([Math.cos(a) * r, Math.sin(a) * r]); }
  for (let i = n; i >= 0; i--) { const a = (-70 + (140 * i) / n) * (Math.PI / 180); out.push([Math.cos(a) * r * 0.55 + r * 0.12, Math.sin(a) * r * 0.75]); }
  out[0] = [out[0]![0], out[0]![1], 's'];
  out[n] = [out[n]![0], out[n]![1], 's'];
  return out;
}

/** Tamsin's weather jar. `rime` fills it (Jar of Rime): frost inside + glow.wonder flecks. */
export function jar(rime = false): Piece[] {
  const glass = lathe([[0.001, 0], [0.07, 0, 's'], [0.078, 0.02], [0.078, 0.12], [0.06, 0.15, 's'], [0.045, 0.16], [0.045, 0.175, 's'], [0.052, 0.18, 's'], [0.001, 0.181]], 12);
  const cloth = lathe([[0.058, 0.162, 's'], [0.062, 0.18], [0.055, 0.2], [0.03, 0.212], [0.001, 0.214]], 10);
  const tie = lathe([[0.051, 0.168, 's'], [0.053, 0.176, 's'], [0.001, 0.177]], 10);
  // wrapY bends round an axis R behind the piece, so a piece wrapped at R sits on the jar when moved +R
  const shine = place(place(wrapY(flat([[-0.01, 0.03], [0.007, 0.03], [0.007, 0.125], [-0.01, 0.118]]), 0.079), { pos: [0, 0, 0.0795] }), { rot: [0, -38, 0] });
  const label = place(wrapY(flat(ellipsePts(0, 0, 0.03, 0.02, 8)), 0.0795), { pos: [0, 0.07, 0.0795] });
  const pieces: Piece[] = [
    { g: glass, token: rime ? T.ice : T.glass }, { g: cloth, token: T.paper }, { g: tie, token: T.wonder, unlit: 1 },
    { g: shine, token: '#f4f1e4', ink: 0, unlit: 1 }, { g: label, token: T.kraft, ink: 0 },
  ];
  if (rime) {
    // frost creeping up the glass (spiky outline wrapped round the front) + glow.wonder flecks
    const frost: Pt[] = [[-0.1, 0.0], [0.1, 0.0], [0.1, 0.05], [0.08, 0.085, 's'], [0.06, 0.055], [0.035, 0.1, 's'], [0.012, 0.06], [-0.012, 0.09, 's'], [-0.035, 0.05], [-0.06, 0.08, 's'], [-0.08, 0.045], [-0.1, 0.07, 's']];
    pieces.push({ g: place(wrapY(extrude(frost, { depth: 0.006, bevel: 0.003, smoothIt: 0 }), 0.082), { pos: [0, 0.004, 0.082] }), token: T.rime });
    for (const [x, y, r] of [[-0.032, 0.112, 0.02], [0.036, 0.1, 0.016], [0.004, 0.132, 0.013]] as const) {
      pieces.push({ g: place(wrapY(place(flat(star(r)), { pos: [x, 0, 0] }), 0.0805), { pos: [0, y, 0.0805] }), token: T.wonder, ink: 0, unlit: 1 });
    }
  }
  return pieces;
}

function star(r: number): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const k = i % 2 ? 0.35 : 1;
    const x = Math.cos(a) * r * k;
    const y = Math.sin(a) * r * k;
    out.push(i % 2 ? [x, y] : [x, y, 's']);
  }
  return out;
}
