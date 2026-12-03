// Item table (ARCHITECTURE §13). Ids are stable strings, never array indices; a removed item gets a save migration
// mapping, never a silent drop. Prices are integer coins (GAME_DESIGN §6, §10).

export type ItemId = 'seed.turnip' | 'seed.moonbean' | 'crop.turnip' | 'crop.moonbean';
export type ItemCategory = 'seed' | 'crop';

export interface ItemDef {
  readonly id: ItemId;
  readonly category: ItemCategory;
  /** Short display name (debug HUD and sheets; the real UI owns final copy). */
  readonly name: string;
  readonly stackMax: number;
  /** Coins paid per item when sold (sell box at dawn, or the stall counter on the spot). Absent = not sellable. */
  readonly sellPrice?: number;
  /** Crop this seed plants. */
  readonly plants?: 'turnip' | 'moonbean';
}

export const ITEMS = {
  'seed.turnip': { id: 'seed.turnip', category: 'seed', name: 'Turnip seeds', stackMax: 99, plants: 'turnip' },
  'seed.moonbean': { id: 'seed.moonbean', category: 'seed', name: 'Moonbean seeds', stackMax: 99, plants: 'moonbean' },
  'crop.turnip': { id: 'crop.turnip', category: 'crop', name: 'Turnip', stackMax: 99, sellPrice: 25 },
  'crop.moonbean': { id: 'crop.moonbean', category: 'crop', name: 'Moonbean', stackMax: 99, sellPrice: 75 },
} as const satisfies Record<ItemId, ItemDef>;

export const isItemId = (s: unknown): s is ItemId => typeof s === 'string' && Object.hasOwn(ITEMS, s);
export const itemDef = (id: ItemId): ItemDef => ITEMS[id];
