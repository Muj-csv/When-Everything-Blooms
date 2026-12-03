/**
 * Hub clock light keys (ART_DIRECTION §4.2, retimed for 0.3: 06:00 dawn → day → 17:30 golden → dusk → 21:00
 * moonlit night → 02:00). Pure data: the LightingDriver (farmLighting.ts) interpolates between neighbouring keys
 * in OKLab-ish linear space and never invents a value. `minute` runs 300 … 1560 (05:00 … 02:00 next morning);
 * a clock time before 05:00 counts as the previous day's late night (timeOfDay + 1440).
 *
 * The 13:00 key equals the 0.2 build's fixed light (s1App: sun #fff0cd × 2.4 from SUN_TOPDOWN, hemi #e9f1ff /
 * #6a6458 × 1.25, sky #d7e6e4), so the accepted daytime look does not move.
 *
 * Fields:
 *  sun       colour, intensity, direction TOWARD the light (x east, y up, z south = toward the viewer). Top-down
 *            (D-041): the light stays in the southern half so shadows fall back (north), behind their casters.
 *  hemi      sky / ground colours and intensity (pack + terrain fill).
 *  sky       scene.background and fog colour (top-down shows no horizon, so one colour does both).
 *  exposure  multiply for IslaMaterial (characters, crops), which carry their own key light: it keeps them in the
 *            same light as the pack world.
 *  night     0 day … 1 night: Moonbean glow, ready-pod halos.
 *  windows   0 … 1: the warm window/door glow of lived-in hub houses.
 */
export interface ClockKey {
  minute: number;
  label: string;
  sun: { color: string; intensity: number; dir: [number, number, number] };
  hemi: { sky: string; ground: string; intensity: number };
  sky: string;
  exposure: string;
  night: number;
  windows: number;
}

export const CLOCK_KEYS: readonly ClockKey[] = [
  { minute: 300, label: '05:00 pre-dawn', sun: { color: '#8fa6e0', intensity: 0.35, dir: [0.55, 0.75, 0.6] },
    hemi: { sky: '#7d8fc4', ground: '#3d3a52', intensity: 0.95 }, sky: '#5d6a98', exposure: '#8e98c4', night: 0.75, windows: 0.7 },
  { minute: 360, label: '06:00 dawn', sun: { color: '#ffc4a0', intensity: 1.8, dir: [0.8, 0.5, 0.5] },
    hemi: { sky: '#d8c8e8', ground: '#6a5068', intensity: 0.95 }, sky: '#efd2d4', exposure: '#f6dcd2', night: 0.15, windows: 0.35 },
  { minute: 450, label: '07:30 morning', sun: { color: '#ffe2c2', intensity: 2.0, dir: [0.45, 0.8, 0.55] },
    hemi: { sky: '#dfe8fa', ground: '#6a6058', intensity: 1.15 }, sky: '#dde3e2', exposure: '#fbefe6', night: 0, windows: 0 },
  { minute: 600, label: '10:00 day', sun: { color: '#fff0d6', intensity: 2.4, dir: [0.05, 1, 0.6] },
    hemi: { sky: '#e9f1ff', ground: '#6a6458', intensity: 1.25 }, sky: '#d7e6e4', exposure: '#ffffff', night: 0, windows: 0 },
  { minute: 780, label: '13:00 day', sun: { color: '#fff0cd', intensity: 2.4, dir: [-0.4, 1, 0.55] },
    hemi: { sky: '#e9f1ff', ground: '#6a6458', intensity: 1.25 }, sky: '#d7e6e4', exposure: '#ffffff', night: 0, windows: 0 },
  { minute: 930, label: '15:30 afternoon', sun: { color: '#ffe6bd', intensity: 2.35, dir: [-0.6, 0.9, 0.5] },
    hemi: { sky: '#eceef6', ground: '#6e6352', intensity: 1.2 }, sky: '#dfe4dc', exposure: '#fff8ec', night: 0, windows: 0 },
  { minute: 1050, label: '17:30 golden', sun: { color: '#ffc88a', intensity: 2.35, dir: [-0.85, 0.62, 0.45] },
    hemi: { sky: '#e4d6e6', ground: '#6a5050', intensity: 0.95 }, sky: '#f1d6b4', exposure: '#ffe6c8', night: 0, windows: 0.15 },
  { minute: 1140, label: '19:00 dusk', sun: { color: '#f2977e', intensity: 1.1, dir: [-0.9, 0.42, 0.4] },
    hemi: { sky: '#9a88c4', ground: '#45364e', intensity: 0.9 }, sky: '#a58fb0', exposure: '#c8a6b8', night: 0.45, windows: 0.75 },
  { minute: 1200, label: '20:00 blue hour', sun: { color: '#8c8fd0', intensity: 0.45, dir: [-0.5, 0.8, 0.6] },
    hemi: { sky: '#5f68a6', ground: '#2c2944', intensity: 0.85 }, sky: '#454f86', exposure: '#8486b4', night: 0.85, windows: 1 },
  { minute: 1260, label: '21:00 moonlit night', sun: { color: '#b3c8f4', intensity: 0.95, dir: [-0.25, 1, 0.7] },
    hemi: { sky: '#4a5a9a', ground: '#1e1f3a', intensity: 0.75 }, sky: '#2c3560', exposure: '#7a86b8', night: 1, windows: 1 },
  { minute: 1440, label: '00:00 midnight', sun: { color: '#a6bdee', intensity: 0.85, dir: [0.1, 1, 0.7] },
    hemi: { sky: '#43528e', ground: '#1b1c36', intensity: 0.7 }, sky: '#273058', exposure: '#7480b2', night: 1, windows: 0.85 },
  { minute: 1560, label: '02:00 late night', sun: { color: '#9cb3e4', intensity: 0.75, dir: [0.35, 1, 0.7] },
    hemi: { sky: '#3d4a84', ground: '#191a32', intensity: 0.65 }, sky: '#232b52', exposure: '#6c78a8', night: 1, windows: 0.55 },
];

/** Pack model ids whose instances get the warm window glow at night (lived-in hub houses only; held regions'
 * chalets and cabins stay dark, ART_DIRECTION §2). */
export const LIT_HOUSES: readonly string[] = ['house-blue', 'house-red'];

/** The driver's clock minute (300 … 1560) for a clock sample's time of day. */
export function clockMinute(timeOfDay: number): number {
  const t = ((timeOfDay % 1440) + 1440) % 1440;
  return t < 300 ? t + 1440 : t;
}
