// URL flags (ARCHITECTURE §19). Dev/test builds honour all of them; prod honours only ?bench, ?grey, ?fx, ?label
// and, for the D-041 comparison round, ?cam=iso|stardew and ?k= (top-down height slope).
// ?fx=1 runs the jar-fx demo (off by default since 0.2; review F5).
// ?grey=1 swaps the pack models for the greybox stand-ins (same placement), for comparison and as a fallback.
export interface Flags {
  bench: boolean; benchSeconds: number; taptest: boolean; release: boolean; grey: boolean;
  fov: number; pitch: number; zoom: number | null; occ: 'off' | 'sil' | 'both'; dpr: number | null;
  focus: { x: number; z: number } | null; label: string; nohud: boolean; fx: boolean;
  /** D-041: 'stardew' = top-down (default), 'iso' = the previous 45° diorama rig. fov/pitch apply only to iso. */
  cam: 'stardew' | 'iso'; k: number | null;
}

const num = (v: string | null, lo: number, hi: number): number | null => {
  if (v === null || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : null;
};

export function parseFlags(search: string, dev: boolean): Flags {
  const q = new URLSearchParams(search);
  const on = (k: string): boolean => q.has(k) && q.get(k) !== '0';
  const f: Flags = {
    bench: on('bench'), benchSeconds: num(q.get('bench'), 5, 120) ?? 20,
    taptest: false, release: false, grey: on('grey'), fov: 22, pitch: 40, zoom: null, occ: 'both', dpr: null,
    focus: null, label: q.get('label')?.slice(0, 80) ?? 'unlabelled-device', nohud: false, fx: on('fx'),
    cam: q.get('cam') === 'iso' ? 'iso' : 'stardew', k: num(q.get('k'), 0.4, 1.5),
  };
  if (q.get('bench') === '1' || q.get('bench') === '') f.benchSeconds = 20;
  if (!dev) return f;
  f.taptest = on('taptest'); f.release = on('release'); f.nohud = on('nohud');
  f.fov = num(q.get('fov'), 10, 60) ?? 22;
  f.pitch = num(q.get('pitch'), 20, 70) ?? 40;
  f.zoom = num(q.get('zoom'), 0, 2);
  f.dpr = num(q.get('dpr'), 0.5, 3);
  const occ = q.get('occ');
  if (occ === 'off' || occ === 'sil' || occ === 'both') f.occ = occ;
  const px = num(q.get('x'), 0, 79), pz = num(q.get('z'), 0, 63);
  if (px !== null && pz !== null) f.focus = { x: px, z: pz };
  return f;
}
