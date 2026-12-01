// Camera numbers (ARCHITECTURE §7, D-041). Data, not logic: tune here, never in render/.
// The default view is the Stardew-style top-down camera: grid-aligned (yaw 0), orthographic, oblique so a ground
// tile is a square on screen and world height maps to screen-up at `k` tiles per metre (screen_y = -z + k·y).

export type ZoomClass = 'phoneLandscape' | 'phonePortrait' | 'desktop';

export const TOPDOWN_CAMERA = {
  /** Screen tiles of height per metre of world height (1.0 = full height, like Stardew's sprites). */
  k: 1.0,
  /** Zoom steps as visible tiles across the screen width, closest first. Default = index 1. */
  zoomTilesWide: {
    phoneLandscape: [11, 15, 20],
    phonePortrait: [7, 9, 12],
    /** At 1280 px wide; other desktop widths scale with the window (Stardew shows more on a bigger window). */
    desktop: [15, 20, 26],
  } satisfies Record<ZoomClass, readonly number[]>,
  defaultZoomIndex: 1,
  /** Desktop reference width for `zoomTilesWide.desktop`, and the clamp on how far a window may scale it. */
  desktopRefWidth: 1280,
  desktopScale: { min: 0.75, max: 1.5 },
  /** The camera centres the player's body, this many metres above the feet. */
  bodyLift: 0.5,
  /** Follow: deadzone (tiles), look-ahead along the velocity (tiles), stiffness (1/s). */
  deadzone: 0.35,
  lead: 0.5,
  omega: 6,
} as const;

/** Phone vs desktop and orientation pick the zoom set. */
export function zoomClass(touch: boolean, width: number, height: number): ZoomClass {
  if (!touch) return 'desktop';
  return height > width ? 'phonePortrait' : 'phoneLandscape';
}
