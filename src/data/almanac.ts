// Your Almanac (GAME_DESIGN §10 O4; ARCHITECTURE §14): the player's real firsts, dated, append-only. ~20 milestone
// types; `per` says whether a type logs once ever ('once') or once per ref ('ref', e.g. first harvest per crop).
// Text lives here as plain templates; the Journal page (Should) renders them. Unknown types in a save are kept
// and skipped by the UI (a later build may add types; the log is never rewritten).

export const ALMANAC_TYPES = {
  arrived: { per: 'once', text: 'Arrived on Brimble.' },
  firstPlanting: { per: 'once', text: 'First planting.' },
  firstHarvest: { per: 'ref', text: 'First harvest: {ref}.' },
  firstMagicalCrop: { per: 'once', text: 'First magical crop: {ref}.' },
  firstSale: { per: 'once', text: 'First sale.' },
  placeRestored: { per: 'ref', text: 'Restored {ref}.' },
  keepsakeFound: { per: 'ref', text: 'Found {ref}.' },
  stillingBottled: { per: 'once', text: 'First stilling bottled.' },
  stillingLetGo: { per: 'once', text: 'First stilling let go.' },
  heldMomentEntered: { per: 'once', text: 'Stepped into a held moment.' },
  stayedUpLate: { per: 'once', text: 'Stayed up past midnight.' },
  telltaleTurned: { per: 'ref', text: 'The Telltale turned.' },
  pathOpened: { per: 'ref', text: 'A path opened.' },
  regionVisited: { per: 'ref', text: 'Visited {ref}.' },
  creatureMet: { per: 'ref', text: 'Met {ref}.' },
  inhabitantMet: { per: 'ref', text: 'Met {ref}.' },
  momentShared: { per: 'ref', text: 'A moment with {ref}.' },
  seasonReleased: { per: 'ref', text: '{ref} came back.' },
  festivalAttended: { per: 'ref', text: 'Went to {ref}.' },
  keepUnkept: { per: 'ref', text: 'Let a keep go.' },
  viewBottled: { per: 'once', text: 'Bottled a view.' },
} as const satisfies Record<string, { per: 'once' | 'ref'; text: string }>;

export type AlmanacType = keyof typeof ALMANAC_TYPES;
export const ALMANAC_CAP = 200;
export const isAlmanacType = (s: unknown): s is AlmanacType => typeof s === 'string' && Object.hasOwn(ALMANAC_TYPES, s);
