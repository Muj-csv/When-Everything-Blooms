// Inventory (ARCHITECTURE §13): a fixed slot array of stacks; the hotbar is slots 0..N-1. The bag, the sell box and
// later chests share this type. Every mutation here is all-or-nothing: callers check `canAdd` / `count` first, so
// "didn't fit" never loses an item. Pure: no three.js, no DOM.
import { type ItemId, itemDef } from '../data/items';

export interface ItemStack { id: ItemId; qty: number }
export interface Inventory { slots: (ItemStack | null)[] }

export function createInventory(size: number): Inventory {
  return { slots: Array.from({ length: size }, () => null) };
}

export function count(inv: Inventory, id: ItemId): number {
  let n = 0;
  for (const s of inv.slots) if (s && s.id === id) n += s.qty;
  return n;
}

/** How many of `id` fit (existing stacks first, then empty slots). */
export function room(inv: Inventory, id: ItemId): number {
  const max = itemDef(id).stackMax;
  let n = 0;
  for (const s of inv.slots) n += s === null ? max : s.id === id ? max - s.qty : 0;
  return n;
}

export const canAdd = (inv: Inventory, id: ItemId, qty: number): boolean => Number.isInteger(qty) && qty > 0 && room(inv, id) >= qty;

/** Add all of qty or nothing. Returns false (and changes nothing) if it would not fit. */
export function add(inv: Inventory, id: ItemId, qty: number): boolean {
  if (!canAdd(inv, id, qty)) return false;
  const max = itemDef(id).stackMax;
  let left = qty;
  for (const s of inv.slots) {
    if (left === 0) break;
    if (s && s.id === id && s.qty < max) { const k = Math.min(left, max - s.qty); s.qty += k; left -= k; }
  }
  for (let i = 0; i < inv.slots.length && left > 0; i++) {
    if (inv.slots[i] !== null) continue;
    const k = Math.min(left, max);
    inv.slots[i] = { id, qty: k };
    left -= k;
  }
  return true;
}

/** Remove qty of `id` from anywhere (last stacks first, so the hotbar stack goes last). All or nothing. */
export function remove(inv: Inventory, id: ItemId, qty: number): boolean {
  if (!Number.isInteger(qty) || qty <= 0 || count(inv, id) < qty) return false;
  let left = qty;
  for (let i = inv.slots.length - 1; i >= 0 && left > 0; i--) {
    const s = inv.slots[i];
    if (!s || s.id !== id) continue;
    const k = Math.min(left, s.qty);
    s.qty -= k; left -= k;
    if (s.qty === 0) inv.slots[i] = null;
  }
  return true;
}

/** Remove qty from one slot. All or nothing. */
export function removeAt(inv: Inventory, slot: number, qty: number): ItemStack | null {
  const s = inv.slots[slot];
  if (!s || !Number.isInteger(qty) || qty <= 0 || s.qty < qty) return null;
  s.qty -= qty;
  if (s.qty === 0) inv.slots[slot] = null;
  return { id: s.id, qty };
}

/** Total items held (debug HUD "inventory count"). */
export const totalItems = (inv: Inventory): number => inv.slots.reduce((n, s) => n + (s?.qty ?? 0), 0);

export const cloneInventory = (inv: Inventory): Inventory => ({ slots: inv.slots.map((s) => (s ? { ...s } : null)) });
