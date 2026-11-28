/**
 * Character data: proportions, palette and part choices per character (WORLD §6, ART_DIRECTION §6).
 * Pure data; kit.ts turns a def into one skinned geometry. Each inhabitant changes ≥3 of the 5 levers
 * (height, head shape, hair/hat mass, signature prop, idle posture).
 *
 * Colours are TOKENS = the lit ("light") band of a 4-band ramp; shadow/mid/highlight are derived per
 * grade (materials/ramps.ts). v2 (D-038): the player's coat moves from #c9654f (1.49:1 on grass) to
 * a deep madder #86352c so the player's coat clears 3:1 against hub grass (S2-REPORT v2).
 */
import type { PoseOffset } from './expressions';

export type Outfit = 'coat' | 'shawlDress' | 'oilskin' | 'smock' | 'jumper' | 'apron';
export type Hair = 'mop' | 'bunPencil' | 'bunBrush' | 'short' | 'none';
export type Hat = 'none' | 'wideBrim' | 'beeVeil' | 'flatCap';
export type Prop = 'hoe' | 'wateringCan' | 'lanternPole' | 'smoker' | 'sketchboard' | 'ruler';

export interface Palette {
  skin: string;
  hair: string;
  /** Biggest colour mass (coat, dress, jumper). */
  main: string;
  second: string;
  accent: string;
  legs: string;
  shoe: string;
  propA: string;
  propB: string;
}

export interface CharacterDef {
  id: string;
  name: string;
  /** Leg length, torso height, body girth, multipliers on the 1.1 m base. */
  legScale: number;
  torsoScale: number;
  girth: number;
  /** Head radii (m): half-width, half-height, half-depth. Base is round 0.25/0.235/0.235. */
  head: [number, number, number];
  outfit: Outfit;
  hair: Hair;
  hat: Hat;
  prop: Prop;
  /** Prop hidden until a tool action (player tool slot). */
  propOnlyInAction?: boolean;
  beard?: boolean;
  scarf?: boolean;
  satchel?: boolean;
  /** Light halo hull behind the ink (readability on dark/busy grounds). Needs an ink material. */
  halo?: boolean;
  cheeks?: boolean;
  palette: Palette;
  /** Idle posture offset (lever 5), layered under every animation. */
  stance: PoseOffset;
}

export const CHARACTERS: Record<string, CharacterDef> = {
  player: {
    id: 'player', name: 'Player',
    legScale: 1, torsoScale: 1, girth: 1, head: [0.25, 0.235, 0.235],
    outfit: 'coat', hair: 'mop', hat: 'none', prop: 'hoe', propOnlyInAction: true,
    scarf: true, satchel: true, cheeks: true, halo: true,
    palette: {
      skin: '#d9a37f', hair: '#4e3529', main: '#86352c', second: '#f1e4c8', accent: '#b07a48',
      legs: '#4f4256', shoe: '#3f302c', propA: '#a8754a', propB: '#8d9493',
    },
    stance: {},
  },
  wyn: {
    id: 'wyn', name: 'Wyn',
    legScale: 0.55, torsoScale: 0.86, girth: 1.38, head: [0.255, 0.23, 0.24],
    outfit: 'shawlDress', hair: 'bunPencil', hat: 'none', prop: 'wateringCan', cheeks: true,
    palette: {
      skin: '#f0c7a6', hair: '#b8b2ab', main: '#6f8a62', second: '#d6a63e', accent: '#efe4cc',
      legs: '#6f8a62', shoe: '#6e4a33', propA: '#7f9fa6', propB: '#8db35a',
    },
    stance: { spine: { rot: [-2, 0, 0] }, head: { rot: [-3, 0, 0] } },
  },
  corwin: {
    id: 'corwin', name: 'Corwin',
    legScale: 1.5, torsoScale: 1.24, girth: 1.04, head: [0.215, 0.255, 0.225],
    outfit: 'oilskin', hair: 'short', hat: 'wideBrim', prop: 'lanternPole', beard: true,
    palette: {
      skin: '#e2b190', hair: '#e8e2d6', main: '#d1ad4c', second: '#56688a', accent: '#8e9aa0',
      legs: '#6f7c86', shoe: '#3f4655', propA: '#6e4a33', propB: '#b99a5a',
    },
    stance: { spine: { rot: [16, 0, 0] }, head: { rot: [-12, 0, 0] }, root: { pos: [0, -0.02, 0] } },
  },
  pell: {
    id: 'pell', name: 'Pell',
    legScale: 1.0, torsoScale: 1.02, girth: 1.2, head: [0.262, 0.226, 0.236],
    outfit: 'smock', hair: 'short', hat: 'beeVeil', prop: 'smoker', cheeks: true,
    palette: {
      skin: '#a8714c', hair: '#5e4130', main: '#ede2c9', second: '#d79f3d', accent: '#e4d2a2',
      legs: '#8a6a4e', shoe: '#5d4433', propA: '#a99c8c', propB: '#7a5a3e',
    },
    stance: { spine: { rot: [5, 0, 0] }, armL: { rot: [-6, 0, -6] }, armR: { rot: [-6, 0, 4] } },
  },
  fen: {
    id: 'fen', name: 'Fen',
    legScale: 1.6, torsoScale: 1.14, girth: 0.8, head: [0.215, 0.25, 0.22],
    outfit: 'jumper', hair: 'bunBrush', hat: 'none', prop: 'sketchboard', cheeks: true,
    palette: {
      skin: '#f1cdb6', hair: '#5d5664', main: '#a896c8', second: '#c9bfdc', accent: '#8b8496',
      legs: '#6c6676', shoe: '#45404f', propA: '#c9b08a', propB: '#efe8d8',
    },
    stance: { hips: { rot: [0, 0, 4] }, spine: { rot: [3, 0, -6] }, head: { rot: [0, 0, 5] } },
  },
  oswin: {
    id: 'oswin', name: 'Oswin',
    legScale: 0.92, torsoScale: 1.04, girth: 1.48, head: [0.272, 0.222, 0.24],
    outfit: 'apron', hair: 'short', hat: 'flatCap', prop: 'ruler',
    palette: {
      skin: '#c88b66', hair: '#8a4a2e', main: '#b4533d', second: '#55708f', accent: '#b88a58',
      legs: '#55708f', shoe: '#5b4030', propA: '#d9a84a', propB: '#8e9aa0',
    },
    stance: { spine: { rot: [-5, 0, 0] }, armL: { rot: [0, 0, 6] }, armR: { rot: [0, 0, -6] } },
  },
};

export const LINEUP = ['wyn', 'corwin', 'player', 'pell', 'fen', 'oswin'] as const;
