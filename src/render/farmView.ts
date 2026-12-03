// Farm render glue (0.3 round A): turns sim Events into calls on the render contract (contracts/farm.ts). The sim
// decides every farm fact; this file only reads selectors and state, and the implementations only draw.
//
// Implementations are discovered at build time: src/render/crops/farmRenderers.ts (soil + crops) and
// src/render/lighting/farmLighting.ts (day/night) when they exist (the Artisan's), else the placeholders in
// farmPlaceholder.ts. `?art=placeholder` (or the older `?farmfx=placeholder`) forces the placeholders.
import { CROPS, isCropId, ripeStage } from '../data/crops';
import type { GameEvent } from '../core/commands';
import type { Sim } from '../core/sim';
import { SIM_HZ } from '../core/sim';
import { soilTags } from '../systems/farming';
import { stepsPerDaySpan } from '../systems/clock';
import { TILLED_LIFT, TileFlag, type TileMap } from '../world/islandMap';
import type {
  ClockSample, CropRenderer, CropTile, FarmLightingModule, FarmRenderContext, FarmRenderersModule, FarmVerb,
  LightingDriver, SoilRenderer, SoilTile,
} from './contracts/farm';
import { createPlaceholderCrops, createPlaceholderLighting, createPlaceholderSoil } from './farmPlaceholder';

const rendererMods = import.meta.glob<FarmRenderersModule>('./crops/farmRenderers.ts', { eager: true });
const lightingMods = import.meta.glob<FarmLightingModule>('./lighting/farmLighting.ts', { eager: true });
const firstMod = <T>(mods: Record<string, T>): T | null => Object.values(mods)[0] ?? null;

export type FarmImpl = 'artisan' | 'placeholder';
const FARM_VERBS = new Set<string>(['till', 'plant', 'water', 'harvest']);

export class FarmView {
  readonly soil: SoilRenderer;
  readonly crops: CropRenderer;
  readonly lighting: LightingDriver;
  readonly impl: { soil: FarmImpl; crops: FarmImpl; lighting: FarmImpl };
  private readonly sentSoil = new Set<number>();
  private readonly sentCrop = new Set<number>();
  private readonly dirty = new Set<number>();
  private readonly map: TileMap;

  constructor(private readonly ctx: FarmRenderContext, private readonly sim: Sim, forcePlaceholder: boolean) {
    this.map = sim.state.map;
    const rm = forcePlaceholder ? null : firstMod(rendererMods), lm = forcePlaceholder ? null : firstMod(lightingMods);
    const pick = <T>(make: ((c: FarmRenderContext) => T) | undefined, fallback: (c: FarmRenderContext) => T, what: string): [T, FarmImpl] => {
      if (make) {
        try { return [make(ctx), 'artisan']; } catch (e) { console.error(`[isla] ${what} renderer failed; using the placeholder`, e); }
      }
      return [fallback(ctx), 'placeholder'];
    };
    const [soil, si] = pick(rm?.createSoilRenderer, createPlaceholderSoil, 'soil');
    const [crops, ci] = pick(rm?.createCropRenderer, createPlaceholderCrops, 'crop');
    const [lighting, li] = pick(lm?.createLightingDriver, createPlaceholderLighting, 'lighting');
    this.soil = soil; this.crops = crops; this.lighting = lighting;
    this.impl = { soil: si, crops: ci, lighting: li };
    ctx.scene.add(soil.object, crops.object);
    this.resyncAll();
  }

  /** Forget what was sent and send every farm tile again (boot, a save load or import). */
  resyncAll(): void {
    for (const i of this.sentSoil) this.soil.removeTile(i);
    for (const i of this.sentCrop) this.crops.removeCrop(i, 'cleared');
    this.sentSoil.clear(); this.sentCrop.clear(); this.dirty.clear();
    const f = this.map.flags;
    for (let i = 0; i < f.length; i++) if (f[i]! & TileFlag.Tilled) this.dirty.add(i);
    for (const i of this.sim.state.crops.keys()) this.dirty.add(i);
    this.flush();
  }

  onEvent(ev: GameEvent): void {
    switch (ev.e) {
      case 'tileChanged': case 'cropChanged': this.dirty.add(ev.tile.i); break;
      case 'cropRemoved':
        this.flush();
        if (this.sentCrop.delete(ev.tile.i)) this.crops.removeCrop(ev.tile.i, 'harvested');
        this.dirty.add(ev.tile.i);
        break;
      case 'verbImpact':
        if (FARM_VERBS.has(ev.verb)) {
          this.flush();
          this.soil.onVerb?.(ev.verb as FarmVerb, ev.tile.i);
          this.crops.onVerb?.(ev.verb as FarmVerb, ev.tile.i);
        }
        break;
    }
  }

  /** Per rendered frame, after the sim stepped. */
  update(dtSec: number, timeSec: number): void {
    this.flush();
    this.soil.update(dtSec, timeSec);
    this.crops.update(dtSec, timeSec);
    this.lighting.setClock(this.clockSample());
    this.lighting.update(dtSec);
  }

  clockSample(): ClockSample {
    const c = this.sim.state.clock;
    // `sub` gains DAY_SPAN_MIN per step and a minute passes at stepsPerDaySpan, so sub / span is the minute's fraction.
    const minute = c.minute + Math.min(0.999, c.sub / stepsPerDaySpan(SIM_HZ));
    return { day: c.day, minute, timeOfDay: ((minute % 1440) + 1440) % 1440, paused: c.holds !== 0 };
  }

  dispose(): void {
    this.ctx.scene.remove(this.soil.object, this.crops.object);
    this.soil.dispose(); this.crops.dispose(); this.lighting.dispose();
  }

  private flush(): void {
    if (this.dirty.size === 0) return;
    const st = this.sim.state, m = this.map;
    for (const i of this.dirty) {
      const x = i % m.width, z = Math.floor(i / m.width);
      const tilled = (m.flags[i]! & TileFlag.Tilled) !== 0;
      const y = Math.max(0, m.height[i] ?? 0) + (tilled ? TILLED_LIFT : 0);
      const tags = soilTags(st, i);
      if (tilled) {
        const t: SoilTile = { i, x, z, y, tilled: true, watered: tags.watered, frost: tags.frost, covered: tags.covered, planted: st.crops.has(i) };
        this.soil.setTile(t);
        this.sentSoil.add(i);
      } else if (this.sentSoil.delete(i)) this.soil.removeTile(i);
      const c = st.crops.get(i);
      if (c && isCropId(c.crop)) {
        const def = CROPS[c.crop], ripe = ripeStage(c.crop);
        const t: CropTile = {
          i, x, z, y, crop: c.crop, stage: c.stage, stageCount: def.stages.length, stageName: def.stages[c.stage]!.name,
          ripe: c.stage >= ripe, paused: c.paused, watered: tags.watered, magical: def.magical,
        };
        this.crops.setCrop(t);
        this.sentCrop.add(i);
      } else if (this.sentCrop.delete(i)) this.crops.removeCrop(i, 'cleared');
    }
    this.dirty.clear();
  }
}
