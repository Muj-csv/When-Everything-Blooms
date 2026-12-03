// Economy numbers (GAME_DESIGN §6, §10, §14). Integer coins; coins never appear on the HUD.
import type { ItemId } from './items';

/** A new game: 50 coins and 9 Turnip seeds (the chest by the door grants them silently in the 0.3 script). */
export const START = {
  coins: 50,
  items: [['seed.turnip', 9]] as readonly (readonly [ItemId, number])[],
  /** With Features.moonbean: the 4 seeds the Telltale Repair will give (stand-in until the Repair lands). */
  moonbeanSeeds: 4,
} as const;

/** Bag size and the hotbar (the first slots of the bag). */
export const BAG = { slots: 24, hotbar: 8 } as const;

/** Wyn's seed stall (honesty shelf): what it sells and for how much. Stock is unlimited in 0.3. */
export const STALL_STOCK: readonly { item: ItemId; price: number }[] = [
  { item: 'seed.turnip', price: 10 },
];

/** Most items in one buy/sell command (guards the honesty tin from a runaway loop). */
export const MAX_TRADE_QTY = 99;
