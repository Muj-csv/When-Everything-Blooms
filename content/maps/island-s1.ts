// Authored S1 island layout, transcribed from docs/design/WORLD.md §5.2 (master, 1 char = 2×2 tiles)
// and §5.3 (0.3 slice, x 22-59, 1 char = 1 tile wide × 2 tiles tall). Generated once; edit by hand from now on.
export const MASTER_ROWS: readonly string[] = [
  `~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~`, // z=0
  `~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~^^^^^^~~~`, // z=2
  `~~""""""""""""""""""""""*******^^S^^^*~~`, // z=4
  `~~"TTTTTTTTTTTTT"^^^^^^"*******^^^^^^*~~`, // z=6
  `~~"TTTTTTTTTTTTT"^^^^^^"*******^^^^^^*~~`, // z=8
  `~~"TTTTTTTTTTTTT"^^^^^^"**************~~`, // z=10
  `~~"TTTTTWTTTTTTT"^^^^^^"**************~~`, // z=12
  `~~"TTTTTTTTTTTTT"K^^^^^"****W*********~~`, // z=14
  `~~"TTTTTTTTTTTTT"^^^^^^"**************~~`, // z=16
  `~~"TTTTTTTTTTTTT"^^^^^^"**************~~`, // z=18
  `~~"TTTTTTTTTTTTT"^^^^^^"**************~~`, // z=20
  `~~"TTTTTTTTTTTTT""""""""**************~~`, // z=22
  `~~""""+""""nnnnnnnnn+nnn**************~~`, // z=24
  `~~."""+"""""""""""""+"""xxxx|"""""""".~~`, // z=26
  `~~.mmmmmmmm"""C""""t+"""""""|"""""""".~~`, // z=28
  `~~.mmmmmmmm"""""""""+"""""""|"hhhhhh".~~`, // z=30
  `~~.mmmmmmmm"""""""""+#s###R#|"hhhhhh".~~`, // z=32
  `~~.mmmmmmmm""FFFFFF""#######|"hhhhhh".~~`, // z=34
  `~~.mmmWmmmm++FFFFFF""#######|"hhhhhh".~~`, // z=36
  `~~.mmmmmmmm""FFFFFF""###o###="hhhWhh".~~`, // z=38
  `~~.mmmmmmmm""FFFFFF""#######|"hhhhhhHHH~`, // z=40
  `~~.mmmmmmmm""""""""""#######|"hhhhhhHHH~`, // z=42
  `~~.mmmmmmmm+++++++++++++++++|"hhhhhh".~~`, // z=44
  `~~.mmmmmmmm"""""""""""""""""|"hhhhhh".~~`, // z=46
  `~~...................$H..b..|.........~~`, // z=48
  `~~....................H...............~~`, // z=50
  `~~~~~~~~~~~~~~~~~~~~~~H~~~~~~~~~~~~~~~~~`, // z=52
  `~~~~~~~~~~~~~~~~~~~~~~H~~~~~~~~~~~~~~~~~`, // z=54
  `~~~~~~~~~~~~~~~~~~~~~~H~~~~~~~~~~~~~~~~~`, // z=56
  `~~~~~~~~~~~~~~~~~~~~~~A~~~~~~~~~~~~~~~~~`, // z=58
  `~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~`, // z=60
  `~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~`, // z=62
];
export const SLICE_X0 = 22;
/** [z, row]; z 54-56 repeat the z=52 row per WORLD §5.3. */
export const SLICE_ROWS: readonly (readonly [number, string])[] = [
  [24, `nnnnnnnnnnnnnnnnnnggnnnnnn****pIppii**`],
  [26, `"""""CCCC"""""""""++""""""xxxxxxppii""`],
  [28, `"""""CCCC"""""""tt++""""""r"""""""||""`],
  [30, `"""""""""l""""""""++########RRRRRR||""`],
  [32, `""""""""""""""""""++#SSSS###RRBRRR||""`],
  [34, `""""FFPPPFFFFFFF""++#SSSS###RRRRRR||""`],
  [36, `++++FFPPPFFFFFFF""++N####l########||""`],
  [38, `""""FFFFFFFFFFFF""++###___oo____##||""`],
  [40, `""""FFFFFFFFFFFF""++###_________##||""`],
  [42, `""""""""""""""""""++###_________##||""`],
  [44, `++++++++++++++++++++++++++++++++++||""`],
  [46, `......................HH..YYYYY...||..`],
  [48, `....................$$HH..YYbbY...||..`],
  [50, `......................HH..............`],
  [52, `~~~~~~~~~~~~~~~~~~~~~~HH~~~~~~~~~~~~~~`],
  [58, `~~~~~~~~~~~~~~~~~~~~~~AA~~~~~~~~~~~~~~`],
];

// ── Prop placement (real pack asset ids from public/assets/manifest.json; null = code-built, D-037) ──────────
/** Weighted picks: [asset id | null for a code-built crop, weight]. */
export type Picks = readonly (readonly [string | null, number])[];

/** Per-tile dressing. Each tile rolls once; the first band whose cumulative `p` exceeds the roll places. */
export interface TileRule { glyphs?: string; terrain?: 'forest' | 'sand'; bands: readonly { p: number; picks: Picks; vary?: boolean }[] }

/** Building stamps: scan the glyph area on a stride and drop a footprint-sized model wherever it fits. */
export interface StampRule { glyph: string; picks: Picks; stride: readonly [number, number]; chance?: number; area?: readonly [number, number, number, number] }

/** Fence runs along x through the first tile row of a glyph band, one piece every `pitch` metres. */
export interface RunRule { glyph: string; asset: string; pitch: number }

/** Hand-placed set pieces: footprint min corner (tiles), quarter-turn yaw, vertical offset in metres. */
export interface Placed { asset: string; x: number; z: number; yaw?: 0 | 1 | 2 | 3; dy?: number }

const HUB_TREES: Picks = [['tree-cypress-a', 3], ['tree-cypress-b', 3], ['tree-round-a', 2], ['tree-round-b', 1]];
const GRASS: Picks = [['grass-tuft-a', 4], ['grass-tuft-b', 3], ['grass-tuft-c', 3]];
const FLOWERS: Picks = [['flower-cup', 1], ['flower-bud', 1]];

export const PLACED: readonly Placed[] = [
  // Middlemead (WORLD §5.3)
  { asset: 'house-blue', x: 28, z: 27 },                       // Keeper's Cottage (C)
  { asset: 'house-red', x: 44, z: 33 },                        // Wyn's shop (S)
  // Wendhouse ruin (R). 0.2 (review): the gate wall stood across the east end of the hub road and read as a closed
  // castle gate; it now runs north-south along the stream at the back of the yard, the tower behind it.
  { asset: 'ruin-tower', x: 50, z: 28 },
  { asset: 'ruin-wall', x: 52, z: 28, yaw: 1 },
  { asset: 'plank-stack', x: 50, z: 31, yaw: 1 },              // Rebuild materials waiting
  { asset: 'ladder', x: 51, z: 34 },
  { asset: 'well', x: 48, z: 38 },                             // the well (o)
  { asset: 'lamp-post', x: 31, z: 30 }, { asset: 'lamp-post', x: 47, z: 36 },
  { asset: 'bench', x: 46, z: 41 }, { asset: 'bench', x: 51, z: 40, yaw: 2 },
  { asset: 'stump', x: 36, z: 31 }, { asset: 'tree-round-b', x: 34, z: 27 }, { asset: 'tree-round-a', x: 25, z: 31 },
  { asset: 'bramble', x: 38, z: 28 }, { asset: 'plant-ruin', x: 38, z: 29 }, { asset: 'rock-small', x: 39, z: 29 }, // Telltale, overgrown (t)
  { asset: 'fence-vine', x: 40, z: 24 },                       // closed north stile (g)
  { asset: 'arch-flowery', x: 22, z: 36, yaw: 1 },             // west stile to Hushmeadow
  { asset: 'honesty-counter', x: 41, z: 48 },                  // Corwin's sell crate ($)
  { asset: 'rowboat', x: 49, z: 48 },                          // Oswin's unfinished boat (b)
  { asset: 'wheelbarrow', x: 48, z: 46 }, { asset: 'plank-stack', x: 50, z: 46 }, // Oswin's yard (Y)
  { asset: 'jetty', x: 44, z: 46, yaw: 1, dy: -1.9 }, { asset: 'jetty', x: 44, z: 53, yaw: 1, dy: -1.9 },
  { asset: 'rowboat', x: 46, z: 56, yaw: 1, dy: -0.3 },        // Corwin's rowboat at the arrival (A)
  // The held edge: Stillwick's rime-line (WORLD §11), x 48-59, z 20-27
  { asset: 'snow-fence-long', x: 48, z: 26 }, { asset: 'snow-bush', x: 53, z: 26 },
  { asset: 'snow-bush', x: 48, z: 27 }, { asset: 'snow-bush', x: 50, z: 27 }, { asset: 'snow-bush', x: 52, z: 27 },
  { asset: 'snow-pine-full', x: 48, z: 24 }, { asset: 'snow-pine-narrow', x: 50, z: 24 }, { asset: 'snow-pine-narrow', x: 51, z: 25 },
  { asset: 'snow-rock-big', x: 58, z: 24 }, { asset: 'snow-pine-tall', x: 59, z: 26 },
  { asset: 'icicle-a', x: 53, z: 24 }, { asset: 'icicle-b', x: 53, z: 25 },
  { asset: 'snow-pine-full', x: 46, z: 21 }, { asset: 'snow-pine-narrow', x: 52, z: 21 }, { asset: 'snow-rock-big', x: 56, z: 22 },
  { asset: 'snow-streetlight', x: 50, z: 20 }, { asset: 'snow-log-pile', x: 47, z: 23 },
  { asset: 'hushbill', x: 54, z: 22 }, { asset: 'hushbill', x: 55, z: 22, yaw: 3 }, { asset: 'hushbill', x: 60, z: 18, yaw: 1 },
  // Wendmills (WORLD §4): held regions, so the sails stand still.
  { asset: 'wendmill-sails', x: 54, z: 13 }, { asset: 'wendmill-sails', x: 15, z: 11 }, { asset: 'wendmill-sails', x: 65, z: 37 },
  { asset: 'wendmill-green', x: 11, z: 36 },
];

export const STAMPS: readonly StampRule[] = [
  { glyph: '#', picks: [['house-blue', 1], ['house-red', 1]], stride: [1, 1] },
  { glyph: 'h', picks: [['stilt-cabin', 1]], stride: [4, 6], chance: 0.5, area: [60, 30, 71, 47] },
  { glyph: '*', picks: [['chalet-a', 1], ['chalet-b', 1]], stride: [6, 5], chance: 0.55, area: [48, 4, 76, 19] },
];

export const RUNS: readonly RunRule[] = [{ glyph: 'n', asset: 'fence-wood', pitch: 1.46 }];

export const TILE_RULES: readonly TileRule[] = [
  { glyphs: 'n', bands: [{ p: 0.5, picks: GRASS }] },
  // 0.2 triangle pass (desktop worst frame): fewer of the 762-tri amber-a, a little less forest-floor leafage.
  { terrain: 'forest', bands: [
    { p: 0.36, picks: [['tree-amber-a', 1], ['tree-amber-b', 5], ['tree-amber-c', 3], ['tree-bare-a', 1]], vary: true },
    { p: 0.46, picks: [['grass-leafy', 1]] },
  ] },
  { glyphs: '*', bands: [
    { p: 0.055, picks: [['snow-pine-tall', 1], ['pine-snowcap', 1]], vary: true },
    { p: 0.08, picks: [['snow-rock-low', 1]] },
    { p: 0.1, picks: [['snow-bush', 1]] },
  ] },
  { glyphs: '^', bands: [{ p: 0.05, picks: [['rock-small', 1]] }, { p: 0.09, picks: [['pine-slim', 1], ['pine-short', 1]], vary: true }] },
  // 0.2: crops only on the planted bed (P); the open field (F) is bare soil to till.
  { glyphs: 'P', bands: [{ p: 0.75, picks: [[null, 1]] }] },
  { glyphs: 'm', bands: [{ p: 0.3, picks: GRASS }, { p: 0.45, picks: FLOWERS }, { p: 0.47, picks: [['tree-cypress-a', 1], ['tree-cypress-b', 1]], vary: true }] },
  { glyphs: '"_', bands: [
    { p: 0.025, picks: HUB_TREES, vary: true },
    { p: 0.032, picks: [['rock-small', 2], ['stump', 1]] },
    { p: 0.22, picks: GRASS },
    { p: 0.25, picks: FLOWERS },
  ] },
  { terrain: 'sand', bands: [{ p: 0.015, picks: [['rock-small', 1]] }] },
];

/**
 * Keep-clear zones for tall dressing (bands with `vary`: trees, pines), tile rects [x0, z0, x1, z1] inclusive.
 * D-041 top-down camera: a tree draws k·height tiles up the screen, so a tall tree just south of the farm field
 * covers the field and the player's start. The tile still rolls (the RNG stream is unchanged), it just stays open.
 */
export const KEEP_CLEAR_TALL: readonly (readonly [number, number, number, number])[] = [
  [24, 42, 39, 46], // the row of meadow between the farm field and the hub road
  [44, 38, 53, 43], // the village green round the well: an open plaza, its bench and the player stay visible
];

/** Inhabitants standing in the hub for S1 (v2 characters, WORLD §6); tile coords, yaw in degrees (0 = facing +z). */
export const NPC_SPOTS: readonly { id: string; x: number; z: number; yawDeg?: number }[] = [
  { id: 'wyn', x: 45.5, z: 37.5 },              // outside her shop
  { id: 'fen', x: 49.5, z: 41.5, yawDeg: 20 },  // on the green, by the well
  { id: 'oswin', x: 52.5, z: 48.5, yawDeg: -60 }, // in his yard, by the boat
  { id: 'corwin', x: 44.8, z: 51.5, yawDeg: 160 }, // on the jetty, lantern pole in hand
  { id: 'pell', x: 27.5, z: 32.5, yawDeg: 70 },   // at the farm's north edge
];

// ── 0.3 farm spots (round A) ────────────────────────────────────────────────────────────────────────────────
/** Places the player acts on to sleep, buy and sell (GAME_DESIGN §3, §10; WORLD §5.3). `rect` = the tiles a tap
 * targets (the building's footprint, inclusive [x0, z0, x1, z1]); `stand` = where the player stands (the bed spot
 * also = where the player wakes); `reach` = how close (metres, from the player to the rect) a sheet's Commands may
 * be sent from. */
export type SpotId = 'bed' | 'stall' | 'sellBox';
export interface FarmSpot { id: SpotId; rect: readonly [number, number, number, number]; stand: { x: number; z: number }; reach: number }
export const FARM_SPOTS: readonly FarmSpot[] = [
  { id: 'bed', rect: [28, 27, 30, 29], stand: { x: 29.5, z: 30.5 }, reach: 1.75 },      // Keeper's Cottage door (house-blue)
  { id: 'stall', rect: [44, 33, 46, 35], stand: { x: 45.5, z: 36.5 }, reach: 1.75 },    // Wyn's shop, the honesty shelf (house-red)
  { id: 'sellBox', rect: [41, 48, 43, 49], stand: { x: 42.5, z: 50.5 }, reach: 1.75 },  // Corwin's sell crate (honesty-counter)
];

/** Glyphs whose soil is frost-touched every night (the 2-tile frost bed by the rime-line, D7). */
export const FROST_BED_GLYPH = 'r';
/** Glyphs of tiles under a roof or canopy (`covered`; none on farm soil in 0.3). */
export const COVERED_GLYPHS = '';
