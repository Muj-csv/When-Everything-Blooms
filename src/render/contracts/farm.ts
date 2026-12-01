// Farm render contract (0.3 First Harvest). STABLE: the Architect owns this file; the Artisan implements it.
//
// The sim (src/core, src/systems) decides every farm fact; render/farmView.ts turns sim Events into calls on the
// three interfaces below, and render never decides gameplay (ARCHITECTURE §5). Implementations draw; they never
// read GameState and never mutate it.
//
// Discovery (no edits to farmView/s1App needed to plug in an implementation):
//   src/render/crops/farmRenderers.ts    may export  createSoilRenderer: CreateSoilRenderer
//                                                     createCropRenderer: CreateCropRenderer
//   src/render/lighting/farmLighting.ts  may export  createLightingDriver: CreateLightingDriver
// farmView loads those modules if they exist (Vite import.meta.glob); a missing file or export falls back to the
// placeholder in render/farmPlaceholder.ts. `?farmfx=placeholder` forces the placeholders (comparison).
//
// Call pattern: calls arrive in bursts (initial sync, a save load, the dawn tick drying every tile). An
// implementation should mark itself dirty in setTile/setCrop/remove* and rebuild once in update(). update() runs
// once per rendered frame, after the sim has stepped. Changes to this file are additive only (new optional members).
import type { Color, DirectionalLight, Fog, HemisphereLight, Object3D, Scene, Vector3 } from 'three';
import type { WorldUniforms } from '../regionTint';

/** Crop ids are data keys (src/data/crops.ts): 'turnip', 'moonbean'. */
export type CropKey = string;

/** Soil state of one farm tile. Untilled ground is never sent (it is terrain). */
export interface SoilTile {
  /** Tile index, z * mapWidth + x. */
  readonly i: number;
  /** Tile min corner in world metres; the centre is (x + 0.5, z + 0.5). */
  readonly x: number;
  readonly z: number;
  /** World y of the tile's top surface (the 0.04 m tilled lift included). */
  readonly y: number;
  readonly tilled: boolean;
  /** Watered today; cleared by the dawn tick. */
  readonly watered: boolean;
  /** Frost-touched tonight: a natural frost bed (2 tiles by the rime-line) or, later, a Jar of Rime until dawn. */
  readonly frost: boolean;
  /** Under a roof or canopy (blocks Moonbean). No covered farm tiles exist in 0.3; the tag is data. */
  readonly covered: boolean;
  /** A crop stands on the tile. */
  readonly planted: boolean;
}

/** One crop on one tile. Stage counts and names are data (GAME_DESIGN §6 via src/data/crops.ts). */
export interface CropTile {
  readonly i: number;
  readonly x: number;
  readonly z: number;
  readonly y: number;
  readonly crop: CropKey;
  /** 0-based visual stage; `stageCount - 1` is ripe. */
  readonly stage: number;
  readonly stageCount: number;
  /** Data name of the stage: Turnip 'seed' | 'sprout' | 'ripe'; Moonbean 'seed' | 'sprout' | 'vine' | 'ripe'. */
  readonly stageName: string;
  readonly ripe: boolean;
  /** Its rule failed last night (Turnip: thirsty droop; Moonbean: closed bud). Never dies. */
  readonly paused: boolean;
  /** The soil is watered today (crops may perk up; the soil look itself is the SoilRenderer's). */
  readonly watered: boolean;
  /** Magical crop (glow / sparkle allowed at night). */
  readonly magical: boolean;
}

/** Verbs the farm can show a beat for (the character clip is separate). */
export type FarmVerb = 'till' | 'plant' | 'water' | 'harvest';

export interface SoilRenderer {
  readonly object: Object3D;
  /** Add or update a tilled tile. */
  setTile(t: SoilTile): void;
  /** The tile is no longer farm soil (only on a save load in 0.3; tilled soil never reverts in play). */
  removeTile(i: number): void;
  /** Optional one-shot beat at a verb's impact tick (dust puff, splash). */
  onVerb?(verb: FarmVerb, i: number): void;
  update(dtSec: number, timeSec: number): void;
  dispose(): void;
}

export interface CropRenderer {
  readonly object: Object3D;
  /** Add or update (new crop, stage change, paused change, watered change). */
  setCrop(c: CropTile): void;
  /** 'harvested' = picked by the player (a pop is welcome); 'cleared' = removed by a load/resync (no beat). */
  removeCrop(i: number, reason: 'harvested' | 'cleared'): void;
  onVerb?(verb: FarmVerb, i: number): void;
  update(dtSec: number, timeSec: number): void;
  dispose(): void;
}

/** The game clock as render sees it, sampled every frame. */
export interface ClockSample {
  /** Day number, 1-based (total days on the island). */
  readonly day: number;
  /**
   * Game minutes since 00:00 of the day's date, fractional (interpolated between whole sim minutes so light moves
   * smoothly): Day 1 starts at 900 (15:00); every later day at 360 (06:00); the day ends by 1560 (02:00 next morning).
   */
  readonly minute: number;
  /** `minute` mod 1440: 0 = midnight, 720 = noon. */
  readonly timeOfDay: number;
  /** The clock is held (a sheet or card is open, or the tab is hidden). */
  readonly paused: boolean;
}

export interface LightingDriver {
  /** Every frame, before update(). */
  setClock(c: ClockSample): void;
  update(dtSec: number): void;
  dispose(): void;
}

/** What the app hands an implementation. Everything here is shared; implementations change values, not wiring. */
export interface FarmRenderContext {
  readonly scene: Scene;
  /** The one shadow-casting light. Its position/target are refit by the app around the camera focus. */
  readonly sun: DirectionalLight;
  readonly hemi: HemisphereLight;
  readonly fog: Fog;
  /** scene.background (mutate in place). */
  readonly background: Color;
  /** Unit vector toward the sun, read by the app at every shadow refit. A driver may change it, then call
   * requestShadowRefit(). */
  readonly sunDir: Vector3;
  requestShadowRefit(): void;
  /** Shared world uniforms (region tint, season table, fx texture, dither). */
  readonly uniforms: WorldUniforms;
  readonly reducedMotion: boolean;
  /** true = the Stardew-style top-down camera (D-041); false = the iso comparison rig. */
  readonly topDown: boolean;
}

export type CreateSoilRenderer = (ctx: FarmRenderContext) => SoilRenderer;
export type CreateCropRenderer = (ctx: FarmRenderContext) => CropRenderer;
export type CreateLightingDriver = (ctx: FarmRenderContext) => LightingDriver;

/** Shape of src/render/crops/farmRenderers.ts (every export optional). */
export interface FarmRenderersModule {
  createSoilRenderer?: CreateSoilRenderer;
  createCropRenderer?: CreateCropRenderer;
}

/** Shape of src/render/lighting/farmLighting.ts. */
export interface FarmLightingModule {
  createLightingDriver?: CreateLightingDriver;
}
