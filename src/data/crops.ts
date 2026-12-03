// Crop table (GAME_DESIGN §6 owns the numbers; ARCHITECTURE §11 owns the shape). Growth runs once per night in
// the DailyTick: if `advanceWhen` holds, days += 1, and if `bonusWhen` also holds, days += 1 + bonusDays. The stage
// is the last one with atDay <= days, capped at ripe. A failed rule pauses the crop; crops never die.
import type { ItemId } from './items';

export type CropId = 'turnip' | 'moonbean';
/** Soil tags a rule can test (ARCHITECTURE §11 soilTags): static tile tags OR active weather-effect tags. */
export type SoilTag = 'watered' | 'frost' | 'covered';
export interface TagExpr { readonly all?: readonly SoilTag[]; readonly none?: readonly SoilTag[] }

export interface CropDef {
  readonly id: CropId;
  readonly seed: ItemId;
  readonly produce: ItemId;
  /** Items per harvest (fixed in 0.3; `rng(seed,'crop',day,tile)` is the seam if a range is ever wanted). */
  readonly yield: number;
  readonly stages: readonly { readonly atDay: number; readonly name: string }[];
  readonly advanceWhen: TagExpr;
  readonly bonusWhen?: TagExpr;
  /** Extra days on a bonus night, on top of the normal +1 (Moonbean on frost: +2 stages in total). */
  readonly bonusDays?: number;
  /** Offer the water verb on this crop (Turnip yes, Moonbean no: "no water verb"). */
  readonly wantsWater: boolean;
  readonly magical: boolean;
  /** Highlight labels (GAME_DESIGN §6). The real UI owns final copy; the sim hands these keys' text through. */
  readonly labels: { readonly paused: string; readonly growing: string; readonly frost: string };
}

export const CROPS = {
  turnip: {
    id: 'turnip', seed: 'seed.turnip', produce: 'crop.turnip', yield: 1,
    stages: [{ atDay: 0, name: 'seed' }, { atDay: 1, name: 'sprout' }, { atDay: 2, name: 'ripe' }],
    advanceWhen: { all: ['watered'] },
    wantsWater: true, magical: false,
    labels: { paused: 'Thirsty: waiting for water', growing: '1 night left', frost: "Turnips don't mind frost" },
  },
  moonbean: {
    id: 'moonbean', seed: 'seed.moonbean', produce: 'crop.moonbean', yield: 1,
    stages: [{ atDay: 0, name: 'seed' }, { atDay: 1, name: 'sprout' }, { atDay: 2, name: 'vine' }, { atDay: 3, name: 'ripe' }],
    advanceWhen: { none: ['covered'] },
    bonusWhen: { all: ['frost'] }, bonusDays: 1,
    wantsWater: false, magical: true,
    labels: { paused: "Can't see the sky", growing: 'Waiting for night sky', frost: 'Frost helps Moonbeans' },
  },
} as const satisfies Record<CropId, CropDef>;

export const isCropId = (s: unknown): s is CropId => typeof s === 'string' && Object.hasOwn(CROPS, s);
export const cropDef = (id: CropId): CropDef => CROPS[id];
/** Index of the ripe stage. */
export const ripeStage = (id: CropId): number => CROPS[id].stages.length - 1;
