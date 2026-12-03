/**
 * The game palette for pixel sprites (D-040): every icon pixel snaps to one of these. Built only from
 * ART_DIRECTION tokens (§2 region families, §9 tokens, §7 crop colours) plus the character ink, so a
 * sprite always sits inside the world's colours. No #000 / #fff (ART_DIRECTION §1).
 */
export const SPRITE_INK = '#2e2230';

export const GAME_PALETTE: Record<string, string> = {
  ink: SPRITE_INK,
  // hub
  grass: '#7fae5c', path: '#cdb68a', thatch: '#d8b36a', 'roof.moss': '#5f8a86', limestone: '#cdbfa8', lantern: '#ffc86b',
  // shared tokens (§9)
  'sea.deep': '#2f6f7a', 'sea.shallow': '#5fc4c0', foam: '#f4f1e4', sand: '#e8d3a5', 'sand.wet': '#c9b07f',
  earth: '#9b6a42', 'earth.dark': '#6b4630', 'soil.dry': '#7a5236', 'soil.wet': '#3f281b', wood: '#a8754a', 'wood.dark': '#6e4a33',
  'glow.wonder': '#c8f0e0', 'shadow.hub': '#4b4f7a',
  // spring
  'hay.gold': '#d9b86a', celadon: '#a8cfb4', 'overcast.lilac': '#b9a9d6', 'mist.lilac': '#d9cfe6', 'leaf.young': '#b5d86a', 'shadow.spring': '#6b6390',
  // summer coast
  'roof.sun': '#d4875e', whitewash: '#f1e9da', sail: '#7fbfb4',
  // autumn
  'canopy.amber': '#e08a3c', rust: '#c4553a', ochre: '#d9a74a', litter: '#b86b3a', 'shade.plum': '#5a3f5e',
  // winter
  snow: '#eef1f4', 'snow.shade': '#b9c6dc', ice: '#a9d4dc', chalet: '#7a5340', window: '#ffc278', 'dusk.blue': '#4d5f8f',
  // observatory
  night: '#1f2a55', starglass: '#b9c8ff', verdigris: '#5f9c8c', brass: '#c9a25a', 'stone.night': '#6a6f8e', starlight: '#f2eedd',
  // sanctuary
  'honey.glass': '#e3b86a', 'teal.deep': '#274c4f', 'stone.pale': '#d8d2c2',
  // crops and actors (§6, §7)
  'turnip.violet': '#9a6fb0', moonleaf: '#a9b4c8', moonpod: '#7b7fb6', 'leaf.warm': '#6f9e48', 'leaf.deep': '#4f7a3a', 'actor.coat': '#86352c',
  // tool metal (items.ts): the only neutral grey, so iron and steel do not snap to teal
  metal: '#8d9493', 'metal.dark': '#5c5f66',
  // darks so shadows do not collapse into the ink
  'plum.dark': '#3d2f4a', 'moss.dark': '#3f5a3a', 'bark.dark': '#4a3428',
};

export const GAME_PALETTE_HEX: string[] = [...new Set(Object.values(GAME_PALETTE).map((h) => h.toLowerCase()))];
