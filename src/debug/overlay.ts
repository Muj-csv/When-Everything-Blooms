// Tiny debug overlay for ?bench / ?taptest results, with a copy-JSON button (phones have no console).
export function showOverlay(title: string, lines: string[], json: unknown): void {
  let el = document.getElementById('isla-overlay');
  if (!el) {
    el = document.createElement('div');
    el.id = 'isla-overlay';
    el.style.cssText = 'position:fixed;left:8px;top:8px;max-width:min(92vw,460px);z-index:10;font:12px/1.35 ui-monospace,monospace;'
      + 'color:#2b2233;background:rgba(255,250,240,.92);border:1px solid #3a2a3f;border-radius:6px;padding:8px 10px;white-space:pre-wrap;pointer-events:auto';
    document.body.appendChild(el);
  }
  const block = document.createElement('div');
  block.style.marginBottom = '6px';
  const h = document.createElement('b'); h.textContent = title;
  const pre = document.createElement('div'); pre.textContent = lines.join('\n');
  const btn = document.createElement('button');
  btn.textContent = 'Copy JSON';
  btn.style.cssText = 'margin-top:4px;font:12px system-ui;padding:6px 10px';
  const text = JSON.stringify(json, null, 2);
  // navigator.clipboard needs a secure context; on a LAN http:// preview fall back to a selected textarea (iOS too).
  const fallback = (): void => {
    const ta = document.createElement('textarea');
    ta.value = text; ta.readOnly = true; ta.style.cssText = 'position:fixed;left:0;top:0;opacity:0';
    document.body.appendChild(ta); ta.focus(); ta.select(); ta.setSelectionRange(0, text.length);
    let ok = false;
    try { ok = document.execCommand('copy'); } catch { ok = false; }
    btn.textContent = ok ? 'Copied' : 'Copy failed: screenshot this box';
    ta.remove();
  };
  btn.onclick = () => {
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(() => { btn.textContent = 'Copied'; }, fallback);
    } else fallback();
  };
  block.append(h, pre, btn);
  el.appendChild(block);
}

export function percentile(sorted: readonly number[], p: number): number {
  if (sorted.length === 0) return NaN;
  const i = Math.min(sorted.length - 1, Math.max(0, Math.ceil((p / 100) * sorted.length) - 1));
  return sorted[i]!;
}

export const round = (v: number, d = 2): number => Math.round(v * 10 ** d) / 10 ** d;
