// Asset manifest contract (ARCHITECTURE §15 step 8), written by tools/pipeline/build.mjs into
// public/assets/manifest.json and fetched at boot. Pure types + lookups: sim-safe (no three.js, no DOM).

export type Collision = 'solid' | 'none' | 'trunk';

export interface ManifestAtlas { variant: string; hash: string; bytes: number; mime: string; size: [number, number] }

export interface ManifestPack {
  bundle: string;              // path relative to the page, e.g. "assets/nature.glb"
  bytes: number; gzBytes: number; models: number;
  atlases: ManifestAtlas[];
  /** SPDX id or named licence from the LICENSES.md ledger; "UNVERIFIED" until the ledger exists. */
  licence: string | null;
  sourceUrl: string | null; attribution: string | null; attributionRequired: boolean;
}

export interface ManifestModel {
  pack: string; node: string;
  footprint: [number, number];
  collision: Collision; tags: string[];
  occluder: boolean; castsShadow: boolean;
  tris: number; prims: number;
  /** Scaled bounding box in metres [x, y, z]; pivot is the bottom centre. */
  size: [number, number, number];
  anims: string[]; animsDropped: string[];
  /** Decimated position-only shadow caster node in the same bundle (casters only). */
  shadowProxy: { node: string; tris: number } | null;
}

export interface AssetManifest { schema: 1; generated: string; packs: Record<string, ManifestPack>; models: Record<string, ManifestModel> }

/** What world placement needs to know about an asset id. */
export interface AssetInfo { footprint: readonly [number, number]; tags: readonly string[]; occluder: boolean; collision: Collision }
export type AssetLookup = (id: string) => AssetInfo | undefined;

export function lookupFromManifest(m: AssetManifest): AssetLookup {
  return (id) => m.models[id];
}

/** Light shape check of a fetched manifest; returns problems (empty = usable). */
export function checkManifest(m: unknown): string[] {
  const out: string[] = [];
  const o = m as Partial<AssetManifest> | null;
  if (!o || o.schema !== 1) return ['manifest schema must be 1'];
  if (!o.packs || !o.models) return ['manifest needs packs and models'];
  for (const [id, mm] of Object.entries(o.models)) {
    if (!o.packs[mm.pack]) out.push(`${id}: pack ${mm.pack} missing`);
    if (!Array.isArray(mm.footprint) || mm.footprint.length !== 2) out.push(`${id}: bad footprint`);
  }
  return out;
}
