// Economy (GAME_DESIGN §10): one currency, integer coins. The seed stall sells seeds and buys produce at the counter
// (paid on the spot); the sell box takes produce now and pays at dawn (DailyTick). Every operation is all-or-nothing:
// a rejected trade changes nothing. Coins never buy restoration. Pure: no three.js, no DOM.
import { MAX_TRADE_QTY, STALL_STOCK } from '../data/economy';
import { isItemId, itemDef, type ItemId } from '../data/items';
import type { RejectReason } from '../core/commands';
import type { GameState } from '../core/state';
import { add, canAdd, removeAt } from './inventory';

export type TradeResult = { ok: true; coins: number; item: ItemId; qty: number } | { ok: false; reason: RejectReason };

const qtyOk = (qty: number): boolean => Number.isInteger(qty) && qty > 0 && qty <= MAX_TRADE_QTY;

export const stallPrice = (item: ItemId): number | null => STALL_STOCK.find((s) => s.item === item)?.price ?? null;

/** Buy from the stall: needs exact funds and room for every item. */
export function buy(st: GameState, item: unknown, qty: number): TradeResult {
  if (!isItemId(item)) return { ok: false, reason: 'badItem' };
  const price = stallPrice(item);
  if (price === null) return { ok: false, reason: 'badItem' };
  if (!qtyOk(qty)) return { ok: false, reason: 'badQty' };
  const cost = price * qty;
  if (st.coins < cost) return { ok: false, reason: 'cantAfford' };
  if (!canAdd(st.bag, item, qty)) return { ok: false, reason: 'bagFull' };
  add(st.bag, item, qty);
  st.coins -= cost;
  return { ok: true, coins: -cost, item, qty };
}

/** Sell from a bag slot. 'stall' pays now; 'sellBox' moves the items into the box (paid at dawn, coins 0 now). */
export function sell(st: GameState, slot: number, qty: number, to: 'stall' | 'sellBox'): TradeResult {
  if (!Number.isInteger(slot) || slot < 0 || slot >= st.bag.slots.length) return { ok: false, reason: 'badSlot' };
  const s = st.bag.slots[slot];
  if (!s) return { ok: false, reason: 'badSlot' };
  const price = itemDef(s.id).sellPrice;
  if (price === undefined) return { ok: false, reason: 'cantSell' };
  if (!qtyOk(qty) || qty > s.qty) return { ok: false, reason: 'badQty' };
  const item = s.id;
  if (to === 'sellBox') {
    if (!canAdd(st.sellBox, item, qty)) return { ok: false, reason: 'bagFull' };
    removeAt(st.bag, slot, qty);
    add(st.sellBox, item, qty);
    return { ok: true, coins: 0, item, qty };
  }
  removeAt(st.bag, slot, qty);
  st.coins += price * qty;
  return { ok: true, coins: price * qty, item, qty };
}

/** Value of what sits in the sell box now (the sell sheet shows it; paid at dawn). */
export function sellBoxValue(st: GameState): number {
  let v = 0;
  for (const s of st.sellBox.slots) if (s) v += (itemDef(s.id).sellPrice ?? 0) * s.qty;
  return v;
}
