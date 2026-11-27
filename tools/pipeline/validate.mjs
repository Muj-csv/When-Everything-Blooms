// Curation rules shared by the pipeline and the unit tests (ARCHITECTURE §15 step 9, ART_DIRECTION §8).
export const EXCLUDED = ['cardboard', 'fall-' + 'guys'];
export const ALLOWED_PACKS = ['nature', 'castle-low-poly', 'beach-2', 'noel', 'construction', 'golf', 'street-furniture', 'casino'];
const COLLISION = ['solid', 'none', 'trunk'];
/** Raw-name patterns that are excluded by default (ART_DIRECTION §8 "Excluded"). */
const BANNED_FILES = [
  /^(car|green-car|red-car|city-bus|city-bus-02|double-deck-bus|.*-sign|traffic-|.*barrier|billboard|bus-stop)/,
  /^(cash-|slot-machine|poker-|roulette|lottery)/,
  /^(ski|slalom|road-barrier|frozen-warning-sign|christmas-ball|gift)/,
  /^(drill-machine|grinder|heat-gun|shipping-container|led-light-tower)/,
  /^(archery|crossbow|siege|circle-swords|.*rack-of-swords|pile-of-swords|.*target|.*spikes|.*skipes|spiked-log)/,
  /^modular-/,
];
const CASINO_APPROVED_FILES = ['dice.glb', 'die.glb', 'die-2-4.glb', 'die-3.glb', 'fortune-wheel.glb', 'club-card.glb', 'heart-card.glb', 'spade-card.glb', 'diamond-card.glb'];

/** Returns a list of human-readable problems; empty = valid. */
export function validateCuration(cur, catalog) {
  const out = [];
  if (cur.schema !== 1) out.push('curation.schema must be 1');
  for (const p of Object.keys(cur.packs)) {
    if (EXCLUDED.includes(p)) out.push(`pack ${p} is excluded and may not be curated`);
    else if (!ALLOWED_PACKS.includes(p)) out.push(`pack ${p} is not an allowed pack`);
  }
  const ids = Object.keys(cur.models);
  if (new Set(ids).size !== ids.length) out.push('duplicate ids');
  for (const [id, m] of Object.entries(cur.models)) {
    const where = `model ${id}`;
    if (!/^[a-z][a-z0-9-]*$/.test(id)) out.push(`${where}: id must be lower-kebab`);
    if (!cur.packs[m.pack]) out.push(`${where}: pack ${m.pack} not declared`);
    if (EXCLUDED.includes(m.pack)) out.push(`${where}: excluded pack`);
    const entry = catalog?.packs?.[m.pack]?.models?.[String(m.file).replace(/\.glb$/, '')];
    if (!entry) { out.push(`${where}: ${m.pack}/${m.file} not in catalog`); continue; }
    if (BANNED_FILES.some((r) => r.test(m.file))) out.push(`${where}: ${m.file} is excluded by default (ART_DIRECTION §8)`);
    if (m.pack === 'casino' && !(m.approved === true && CASINO_APPROVED_FILES.includes(m.file))) out.push(`${where}: casino props need approved:true and must be dice/cards/fortune wheel`);
    const s = m.scale ?? cur.packs[m.pack]?.scale ?? 1;
    if (!(s >= 0.25 && s <= 12)) out.push(`${where}: scale ${s} outside 0.25-12`);
    const big = Math.max(...entry.size) * s, small = Math.max(...entry.size.map((v) => v * s));
    if (big > 16 || small < 0.05) out.push(`${where}: scaled size ${big.toFixed(2)} m is not sane (0.05-16 m)`);
    if (!Array.isArray(m.footprint) || m.footprint.length !== 2 || !m.footprint.every((v) => Number.isInteger(v) && v >= 1 && v <= 8)) out.push(`${where}: footprint must be [w,d] integers 1-8`);
    if (!COLLISION.includes(m.collision)) out.push(`${where}: collision must be one of ${COLLISION.join('|')}`);
    if (typeof m.shadowCaster !== 'boolean' || typeof m.occluder !== 'boolean') out.push(`${where}: shadowCaster/occluder must be boolean`);
    if (!Array.isArray(m.tags) || m.tags.length === 0) out.push(`${where}: needs tags`);
  }
  return out;
}
