// Farming (GAME_DESIGN §6, ARCHITECTURE §11): soil tags, plant / water / harvest, the overnight growth rule and the
// facts the auto-tool table reads. Tile states: grass → tilled (dry) → tilled wet → planted (stage n, dry/wet) →
// ripe → harvested (tilled dry). Crops pause, never die. Pure: no three.js, no DOM, no wall clock.
import { CROPS, type CropDef, type CropId, ripeStage, type SoilTag, type TagExpr } from '../data/crops';
import { itemDef, type ItemId } from '../data/items';
import type { CropState, GameState } from '../core/state';
import { SoilBit } from '../core/state';
import { TileFlag } from '../world/islandMap';

export interface SoilTags { watered: boolean; frost: boolean; covered: boolean }

/** ARCHITECTURE §11 soilTags: static tile tags (frost bed, covered) OR active weather-effect tags. */
export function soilTags(st: GameState, i: number): SoilTags {
  const bits = st.staticTags[i]! | st.fx[i]!;
  return {
    watered: (st.map.flags[i]! & TileFlag.Watered) !== 0 || (bits & SoilBit.Wet) !== 0,
    frost: (bits & SoilBit.Frost) !== 0,
    covered: (bits & SoilBit.Covered) !== 0,
  };
}

export function tagsHold(e: TagExpr, t: SoilTags): boolean {
  const has = (k: SoilTag): boolean => t[k];
  return (e.all ?? []).every(has) && !(e.none ?? []).some(has);
}

/** The stage for a number of credited nights: the last stage with atDay <= days. */
export function stageFor(def: CropDef, days: number): number {
  let s = 0;
  for (let k = 0; k < def.stages.length; k++) if (def.stages[k]!.atDay <= days) s = k;
  return s;
}

export const isRipe = (c: CropState): boolean => c.stage >= ripeStage(c.crop);

/** The crop a selected item plants, or null (not a seed). */
export function seedCrop(item: ItemId | null): CropId | null {
  if (item === null) return null;
  const d = itemDef(item);
  return d.category === 'seed' && d.plants ? d.plants : null;
}

/** Plant on a tilled, empty tile. The caller has already removed the seed. */
export function plantAt(st: GameState, i: number, crop: CropId): CropState {
  const c: CropState = { crop, days: 0, stage: 0, paused: false };
  st.crops.set(i, c);
  st.map.flags[i] = st.map.flags[i]! | TileFlag.Planted;
  return c;
}

export function waterAt(st: GameState, i: number): void {
  st.map.flags[i] = st.map.flags[i]! | TileFlag.Watered;
}

/** Pick a ripe crop: the tile goes back to tilled dry. Returns what it yields. */
export function harvestAt(st: GameState, i: number): { crop: CropId; item: ItemId; qty: number } | null {
  const c = st.crops.get(i);
  if (!c || !isRipe(c)) return null;
  const def = CROPS[c.crop];
  st.crops.delete(i);
  st.map.flags[i] = st.map.flags[i]! & ~(TileFlag.Planted | TileFlag.Watered);
  return { crop: c.crop, item: def.produce, qty: def.yield };
}

export interface NightResult { i: number; crop: CropState; advanced: number; ripened: boolean }

/**
 * DailyTick step 1 (ARCHITECTURE §10): every crop checks its own rule against tonight's tags, in tile order. A failed
 * rule pauses the crop; a ripe crop just waits. Never removes a crop.
 */
export function growNight(st: GameState): NightResult[] {
  const out: NightResult[] = [];
  for (const i of [...st.crops.keys()].sort((a, b) => a - b)) {
    const c = st.crops.get(i)!;
    const def: CropDef = CROPS[c.crop];
    const ripe = ripeStage(c.crop);
    if (c.stage >= ripe) { c.paused = false; continue; }
    const t = soilTags(st, i);
    if (!tagsHold(def.advanceWhen, t)) {
      c.paused = true;
      out.push({ i, crop: c, advanced: 0, ripened: false });
      continue;
    }
    let add = 1;
    if (def.bonusWhen && tagsHold(def.bonusWhen, t)) add += def.bonusDays ?? 0;
    const before = c.stage;
    c.days = Math.min(def.stages[ripe]!.atDay, c.days + add);
    c.stage = stageFor(def, c.days);
    c.paused = false;
    out.push({ i, crop: c, advanced: c.stage - before, ripened: c.stage >= ripe });
  }
  return out;
}

/** DailyTick step 3: the soil dries. Returns the tiles that were wet. */
export function dryAll(st: GameState): number[] {
  const f = st.map.flags, wet: number[] = [];
  for (let i = 0; i < f.length; i++) if (f[i]! & TileFlag.Watered) { f[i] = f[i]! & ~TileFlag.Watered; wet.push(i); }
  return wet;
}

/** What the auto-tool needs to know about the crop on tile i. */
export function cropFacts(st: GameState, i: number): { ripe: boolean; wantsWater: boolean } | null {
  const c = st.crops.get(i);
  return c ? { ripe: isRipe(c), wantsWater: CROPS[c.crop].wantsWater } : null;
}

/** The highlight label for a farm tile (GAME_DESIGN §6; the real UI owns final copy). */
export function farmLabel(st: GameState, i: number, selectedSeed: CropId | null): string | null {
  const c = st.crops.get(i), t = soilTags(st, i);
  if (c) {
    const def = CROPS[c.crop];
    if (isRipe(c)) return 'Ripe';
    if (c.crop === 'moonbean' && t.covered) return def.labels.paused;
    if (def.wantsWater) return t.watered ? (c.stage === ripeStage(c.crop) - 1 ? def.labels.growing : 'Watered') : def.labels.paused;
    return t.frost ? def.labels.frost : def.labels.growing;
  }
  if (selectedSeed === 'moonbean' && t.covered) return 'Covered: Moonbeans need open sky';
  if (selectedSeed !== null && t.frost) return CROPS[selectedSeed].labels.frost;
  return null;
}
