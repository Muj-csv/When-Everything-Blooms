// Region table for the region map (ARCHITECTURE §6, §10). Index = value stored in TileMap.region and in the
// R8 region-map texture; it is also the row of the uSeason[8] uniform table. Ids are data keys only.

export type RegionId = 'hub' | 'spring' | 'summer-coast' | 'autumn' | 'winter' | 'observatory' | 'sanctuary';

export interface RegionRow {
  readonly region: RegionId;
  /** Held pocket (O1): a region-map value that is not a region id; it shares its region's season row. */
  readonly pocket?: boolean;
  readonly windMul?: number;
}

export const REGION_TABLE: readonly RegionRow[] = [
  { region: 'hub' },          // 0
  { region: 'spring' },       // 1
  { region: 'summer-coast' }, // 2
  { region: 'autumn' },       // 3
  { region: 'winter' },       // 4
  { region: 'observatory' },  // 5
  { region: 'sanctuary' },    // 6
  { region: 'winter', pocket: true, windMul: 0.15 }, // 7: held pocket inside the rime-line
];

export const REGION_INDEX = {
  hub: 0, spring: 1, summerCoast: 2, autumn: 3, winter: 4, observatory: 5, sanctuary: 6, winterPocket: 7,
} as const;
