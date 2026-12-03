// TEMPORARY debug HUD for 0.3 round A (the real UI replaces it next round). It reads the sim and sends Commands only
// (ARCHITECTURE §5 ui rules): clock pill text, the hotbar (1-8 / tap), what is selected, the item count, the save
// leaf, buttons that walk to the bed / stall / sell box, and the sheets those spots open (sleep, seed stall, sell box)
// plus the wake card. Coins show only inside the stall and sell-box sheets, never on the HUD (GAME_DESIGN §10).
// Every sheet and card holds the clock while open.
import type { Command, GameEvent, HoldReason, RejectReason } from '../../core/commands';
import type { Sim } from '../../core/sim';
import { BAG, STALL_STOCK } from '../../data/economy';
import { CLOCK } from '../../data/time';
import { itemDef } from '../../data/items';
import { almanacLine } from '../../systems/almanac';
import { sellBoxValue } from '../../systems/economy';
import { totalItems } from '../../systems/inventory';
import type { SpotId } from '../../../content/maps/island-s1';

export interface DebugHudHost {
  sim: Sim;
  send(cmd: Command): void;
  /** The tile a tap on the spot's building targets. */
  doorTile(id: SpotId): number;
  exportSave(): string;
  importSave(file: File): Promise<string | null>;
  saveStatus(): string;
}

const REASONS: Partial<Record<RejectReason, string>> = {
  bagFull: 'Your bag is full.', cantAfford: 'Not enough coins.', cantSell: 'That can\'t be sold.', notHere: 'Walk over there first.',
  unreachable: 'Can\'t get there.',
};
const BTN = 'min-width:48px;min-height:44px;padding:6px 10px;font:600 14px system-ui;border-radius:10px;border:1px solid #6b5a4a;background:#fff8ec;color:#2d2418;cursor:pointer';
const PLATE = 'background:rgba(255,250,240,.94);color:#2d2418;border:1px solid #b9a88f;border-radius:12px;box-shadow:0 2px 10px #0003';

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, css: string, text = ''): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  e.style.cssText = css;
  if (text) e.textContent = text;
  return e;
};

export class DebugHud {
  readonly root: HTMLDivElement;
  private readonly clock: HTMLDivElement;
  private readonly info: HTMLDivElement;
  private readonly hotbar: HTMLDivElement;
  private readonly toast: HTMLDivElement;
  private readonly sheetBox: HTMLDivElement;
  private sheet: { kind: SpotId | 'wake' | 'save'; hold: HoldReason } | null = null;
  private lastText = '';
  private toastUntil = 0;
  private now = 0;
  private readonly fileInput: HTMLInputElement;

  constructor(private readonly host: DebugHudHost) {
    const root = el('div', 'position:fixed;inset:0;pointer-events:none;z-index:6;font:14px/1.3 system-ui');
    root.dataset.debugHud = '1';
    this.root = root;
    const top = el('div', `position:absolute;left:calc(8px + env(safe-area-inset-left));top:calc(8px + env(safe-area-inset-top));${PLATE};padding:6px 8px;pointer-events:auto;max-width:min(300px,calc(100vw - 96px))`);
    this.clock = el('div', 'font:700 15px system-ui');
    this.clock.setAttribute('role', 'timer');
    this.info = el('div', 'font:13px system-ui;opacity:.85;margin-top:2px');
    const row = el('div', 'display:flex;flex-wrap:wrap;gap:4px;margin-top:4px');
    const go = (label: string, id: SpotId) => {
      const b = el('button', BTN, label);
      b.onclick = () => this.host.send({ t: 'act', tile: { area: 'island', i: this.host.doorTile(id) } });
      b.dataset.go = id;
      return b;
    };
    const saveBtn = el('button', BTN, 'Save…');
    saveBtn.onclick = () => this.open('save');
    saveBtn.dataset.go = 'save';
    row.append(go('Bed', 'bed'), go('Stall', 'stall'), go('Sell box', 'sellBox'), saveBtn);
    const tag = el('div', 'font:10px system-ui;opacity:.55;margin-top:4px', 'debug HUD (temporary)');
    top.append(this.clock, this.info, row, tag);
    // Bottom-left, clear of the zoom buttons (bottom-right) and above the build tag.
    this.hotbar = el('div', `position:absolute;left:calc(8px + env(safe-area-inset-left));bottom:calc(20px + env(safe-area-inset-bottom));display:flex;gap:4px;${PLATE};padding:5px;pointer-events:auto;max-width:calc(100vw - 130px);overflow-x:auto`);
    this.hotbar.setAttribute('role', 'toolbar');
    this.hotbar.setAttribute('aria-label', 'Hotbar');
    this.toast = el('div', `position:absolute;left:50%;transform:translateX(-50%);bottom:calc(86px + env(safe-area-inset-bottom));${PLATE};padding:6px 12px;display:none;max-width:80vw;text-align:center`);
    this.toast.setAttribute('aria-live', 'polite');
    this.sheetBox = el('div', 'position:absolute;inset:0;display:none;align-items:center;justify-content:center;background:rgba(20,16,10,.35);pointer-events:auto');
    this.sheetBox.onclick = (e) => { if (e.target === this.sheetBox) this.close(); };
    this.fileInput = el('input', 'display:none');
    this.fileInput.type = 'file';
    this.fileInput.accept = '.islasave,application/json';
    this.fileInput.onchange = async () => {
      const f = this.fileInput.files?.[0];
      this.fileInput.value = '';
      if (!f) return;
      const err = await this.host.importSave(f);
      this.close();
      this.say(err ? `Import failed: ${err}` : 'Save imported.');
    };
    root.append(top, this.hotbar, this.toast, this.sheetBox, this.fileInput);
    document.body.appendChild(root);
    // While a sheet is open the keys belong to it (no walking or acting behind it); 1-8 pick a hotbar slot.
    window.addEventListener('keydown', (e) => {
      const k = e.key.toLowerCase();
      if (this.sheet) {
        if (k === 'escape') this.close();
        if (!['tab', 'enter'].includes(k)) e.stopImmediatePropagation();
        return;
      }
      if (/^[1-8]$/.test(k) && !e.repeat) this.host.send({ t: 'selectSlot', slot: Number(k) - 1 });
    }, { capture: true });
    this.renderHotbar();
  }

  get sheetOpen(): string | null { return this.sheet?.kind ?? null; }

  onEvent(ev: GameEvent): void {
    switch (ev.e) {
      case 'spotVisited': this.open(ev.spot); break;
      case 'dayStarted': this.wake(ev); break;
      case 'itemsChanged': case 'slotSelected': case 'coinsChanged': this.renderHotbar(); this.refreshSheet(); break;
      case 'itemsGained': this.say(`+${ev.qty} ${itemDef(ev.item).name}`); break;
      case 'almanacLogged': { const line = almanacLine(ev.entry); if (line) this.say(`Almanac · ${line}`); break; }
      case 'clockNudge': this.say('It\'s getting late.'); break;
      case 'commandRejected': { const r = REASONS[ev.reason]; if (r) this.say(r); break; }
    }
  }

  /** Per frame: the clock line and the info line (text only changes once a game minute). */
  update(nowMs: number): void {
    this.now = nowMs;
    const sim = this.host.sim, st = sim.state;
    const sel = st.bag.slots[st.player.selected];
    const text = `${sim.clockLabel()}${sim.clockHeld ? ' (paused)' : ''}|Holding: ${sel ? `${itemDef(sel.id).name} ×${sel.qty}` : 'nothing'} · Bag: ${totalItems(st.bag)} items · ${this.host.saveStatus()}`;
    if (text !== this.lastText) {
      this.lastText = text;
      const [a, b] = text.split('|');
      this.clock.textContent = a!;
      this.info.textContent = b!;
    }
    if (this.toastUntil && nowMs > this.toastUntil) { this.toast.style.display = 'none'; this.toastUntil = 0; }
  }

  say(text: string): void {
    this.toast.textContent = text;
    this.toast.style.display = 'block';
    this.toastUntil = this.now + 2600;
  }

  private renderHotbar(): void {
    const st = this.host.sim.state;
    this.hotbar.replaceChildren();
    for (let k = 0; k < BAG.hotbar; k++) {
      const s = st.bag.slots[k], on = st.player.selected === k;
      const b = el('button', `${BTN};min-width:52px;padding:4px;font:600 12px system-ui;${on ? 'background:#ffe08a;border:2px solid #2d2418' : ''}`);
      b.textContent = s ? `${k + 1} ${itemDef(s.id).name.replace(' seeds', '')} ×${s.qty}` : `${k + 1} ·`;
      b.title = s ? itemDef(s.id).name : 'empty';
      b.setAttribute('aria-pressed', String(on));
      b.dataset.slot = String(k);
      b.onclick = () => this.host.send({ t: 'selectSlot', slot: k });
      this.hotbar.appendChild(b);
    }
  }

  private open(kind: SpotId | 'save'): void {
    this.close();
    this.sheet = { kind, hold: 'sheet' };
    this.host.send({ t: 'clockHold', on: true, reason: 'sheet' });
    this.refreshSheet();
    this.sheetBox.style.display = 'flex';
  }

  private wake(ev: Extract<GameEvent, { e: 'dayStarted' }>): void {
    this.close();
    this.sheet = { kind: 'wake', hold: 'card' };
    this.host.send({ t: 'clockHold', on: true, reason: 'card' });
    const r = ev.report;
    const lines = [
      r.seasonLooped ? `${this.host.sim.seasonName()} again.` : '',
      r.passedOut ? 'You dozed off and woke at home.' : '',
      r.ripened ? `${r.ripened} crop${r.ripened > 1 ? 's are' : ' is'} ready.` : r.grew ? `${r.grew} crop${r.grew > 1 ? 's' : ''} grew.` : '',
      r.paused ? `${r.paused} waiting (thirsty or no sky).` : '',
      r.paid ? `The sell box paid ${r.paid}.` : '',
    ].filter(Boolean);
    this.render(`Day ${ev.day} · 06:00`, lines.length ? lines : ['A quiet night.'], [['Good morning', () => this.close()]]);
    this.sheetBox.style.display = 'flex';
  }

  private close(): void {
    if (!this.sheet) return;
    this.host.send({ t: 'clockHold', on: false, reason: this.sheet.hold });
    this.sheet = null;
    this.sheetBox.style.display = 'none';
    this.sheetBox.replaceChildren();
  }

  private refreshSheet(): void {
    const s = this.sheet;
    if (!s || s.kind === 'wake') return;
    const sim = this.host.sim, st = sim.state;
    const sellables = st.bag.slots.map((x, slot) => ({ x, slot })).filter((v) => v.x && itemDef(v.x.id).sellPrice !== undefined);
    if (s.kind === 'bed') {
      const early = st.clock.minute < CLOCK.earlyBedMinute;
      this.render('Sleep until morning?', [early ? 'It\'s still early.' : 'Crops grow overnight; the soil dries; the sell box pays.'],
        [['Sleep', () => { this.close(); this.host.send({ t: 'sleep' }); }], ['Not yet', () => this.close()]]);
    } else if (s.kind === 'stall') {
      const rows: [string, () => void][] = [];
      for (const it of STALL_STOCK) {
        const n = itemDef(it.item).name;
        rows.push([`Buy 1 ${n} (${it.price})`, () => this.host.send({ t: 'buy', item: it.item, qty: 1 })]);
        rows.push([`Buy 9 ${n} (${it.price * 9})`, () => this.host.send({ t: 'buy', item: it.item, qty: 9 })]);
      }
      for (const { x, slot } of sellables) rows.push([`Sell ${x!.qty} ${itemDef(x!.id).name} (${(itemDef(x!.id).sellPrice ?? 0) * x!.qty})`, () => this.host.send({ t: 'sell', slot, qty: x!.qty, to: 'stall' })]);
      rows.push(['Done', () => this.close()]);
      this.render('Wyn\'s seed stall (honesty tin)', [`Coins: ${st.coins}`, 'Produce sold here is paid on the spot.'], rows);
    } else if (s.kind === 'sellBox') {
      const rows: [string, () => void][] = sellables.map(({ x, slot }) => [`Put in ${x!.qty} ${itemDef(x!.id).name}`, () => this.host.send({ t: 'sell', slot, qty: x!.qty, to: 'sellBox' })]);
      rows.push(['Done', () => this.close()]);
      this.render('Sell box', [`Coins: ${st.coins}`, `In the box: ${sellBoxValue(st)} (paid at dawn)`, ...(sellables.length ? [] : ['Nothing to sell yet.'])], rows);
    } else if (s.kind === 'save') {
      this.render('Save', [`Status: ${this.host.saveStatus()}`, 'Saves on sleep, every 2 game hours and when the tab is hidden.'], [
        ['Export save file', () => { const name = this.host.exportSave(); this.say(`Exported ${name}`); }],
        ['Import save file…', () => this.fileInput.click()],
        ['Done', () => this.close()],
      ]);
    }
  }

  private render(title: string, lines: string[], buttons: [string, () => void][]): void {
    const card = el('div', `${PLATE};padding:14px 16px;min-width:min(320px,88vw);max-width:92vw;max-height:80vh;overflow:auto`);
    card.setAttribute('role', 'dialog');
    card.setAttribute('aria-modal', 'true');
    card.setAttribute('aria-label', title);
    card.dataset.sheet = this.sheet?.kind ?? '';
    card.append(el('div', 'font:700 17px system-ui;margin-bottom:6px', title));
    for (const l of lines) card.append(el('div', 'font:15px system-ui;margin:2px 0', l));
    const bar = el('div', 'display:flex;flex-direction:column;gap:6px;margin-top:10px');
    for (const [label, fn] of buttons) {
      const b = el('button', `${BTN};text-align:left;font:600 15px system-ui`, label);
      b.onclick = fn;
      bar.append(b);
    }
    card.append(bar);
    this.sheetBox.replaceChildren(card);
    (bar.firstElementChild as HTMLButtonElement | null)?.focus({ preventScroll: true });
  }
}
