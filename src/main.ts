// Boot entry. Phase 2: S1 render/perf spike lives in src/render and src/debug (see ARCHITECTURE §22).
const stamp = document.createElement('div');
stamp.textContent = `When Everything Blooms · dev · ${__BUILD__}`;
stamp.style.cssText = 'position:fixed;left:8px;bottom:8px;font:12px system-ui;color:#334;opacity:.7';
document.body.appendChild(stamp);
