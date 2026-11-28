// Terrain view: world/chunkMesher builds 16×16-tile chunks (the edit unit: a tile edit re-meshes one chunk), and
// this view draws them in 2×2-chunk groups (one Mesh per 32×32 tiles), which cuts terrain draws ~2.5× at the same
// edit cost plus a cheap array copy (0.2 draw-call pass, ARCHITECTURE §17). Cliff skirts cast shadows through
// ONE merged, colour-less mesh on layer 1 (only the shadow camera renders it): heights never change at runtime,
// so it is built once and costs a single shadow draw. Plus the sea plane. Kept code.
import { BufferAttribute, BufferGeometry, DoubleSide, Group, Mesh, type Material, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry } from 'three';
import { type ChunkMeshData, chunkCounts, meshChunk } from '../world/chunkMesher';
import { type TileMap, WATER_Y } from '../world/islandMap';

const SKIRT_SHADOW_MATERIAL = new MeshBasicMaterial({ colorWrite: false, side: DoubleSide });
/** Mesher chunks per drawn group, per axis. */
const GROUP = 2;

export class TerrainView {
  readonly group = new Group();
  /** Drawn terrain meshes (one per GROUP×GROUP mesher chunks). */
  readonly chunks: Mesh[] = [];
  /** The merged skirt shadow caster (layer 1). */
  readonly shadow: Mesh;
  readonly water: Mesh;
  /** Count of mesher chunk (re)builds; the release tween must leave it unchanged. */
  builds = 0;
  lastBuildMs = 0;
  private readonly cx: number;
  private readonly cz: number;
  private readonly gx: number;
  private readonly data: ChunkMeshData[] = [];

  constructor(private readonly map: TileMap, private readonly material: Material, now: () => number) {
    const t0 = now();
    const { cx, cz } = chunkCounts(map);
    this.cx = cx; this.cz = cz;
    this.gx = Math.ceil(cx / GROUP);
    const gz = Math.ceil(cz / GROUP);
    for (let z = 0; z < cz; z++) for (let x = 0; x < cx; x++) { this.data[z * cx + x] = meshChunk(map, x, z); this.builds++; }
    for (let z = 0; z < gz; z++) for (let x = 0; x < this.gx; x++) {
      const mesh = new Mesh(new BufferGeometry(), material);
      mesh.name = `terrain-${x}-${z}`;
      mesh.castShadow = false; mesh.receiveShadow = true;
      mesh.matrixAutoUpdate = false;
      this.chunks.push(mesh);
      this.group.add(mesh);
      this.upload(x, z);
    }
    this.shadow = new Mesh(this.skirtGeometry(), SKIRT_SHADOW_MATERIAL);
    this.shadow.name = 'terrain-shadow';
    this.shadow.layers.set(1);
    this.shadow.castShadow = true; this.shadow.receiveShadow = false;
    this.shadow.matrixAutoUpdate = false;
    this.group.add(this.shadow);
    const sea = new PlaneGeometry(260, 260);
    sea.rotateX(-Math.PI / 2);
    this.water = new Mesh(sea, new MeshStandardMaterial({ color: 0x6fb3bd, roughness: 0.35, metalness: 0 }));
    this.water.name = 'water';
    this.water.position.set(map.width / 2, WATER_Y, map.depth / 2);
    this.water.receiveShadow = true;
    this.water.updateMatrix();
    this.water.matrixAutoUpdate = false;
    this.lastBuildMs = (now() - t0) / this.builds; // mean per chunk for the initial build
  }

  /** Re-mesh one 16×16 mesher chunk (a tile edit calls this for its chunk only) and re-upload its group. */
  rebuild(x: number, z: number, now: () => number): void {
    const t0 = now();
    this.data[z * this.cx + x] = meshChunk(this.map, x, z);
    this.builds++;
    this.upload(Math.floor(x / GROUP), Math.floor(z / GROUP));
    this.lastBuildMs = now() - t0;
  }

  private parts(gx: number, gz: number): ChunkMeshData[] {
    const out: ChunkMeshData[] = [];
    for (let z = gz * GROUP; z < Math.min(this.cz, (gz + 1) * GROUP); z++) {
      for (let x = gx * GROUP; x < Math.min(this.cx, (gx + 1) * GROUP); x++) out.push(this.data[z * this.cx + x]!);
    }
    return out;
  }

  /** Concatenate a group's chunk arrays into its mesh. */
  private upload(gx: number, gz: number): void {
    const parts = this.parts(gx, gz);
    let nv = 0, ni = 0;
    for (const d of parts) { nv += d.positions.length / 3; ni += d.indices.length; }
    const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), col = new Float32Array(nv * 3);
    const idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
    let vo = 0, io = 0;
    for (const d of parts) {
      pos.set(d.positions, vo * 3); nor.set(d.normals, vo * 3); col.set(d.colors, vo * 3);
      for (let k = 0; k < d.indices.length; k++) idx[io + k] = d.indices[k]! + vo;
      vo += d.positions.length / 3; io += d.indices.length;
    }
    const g = this.chunks[gz * this.gx + gx]!.geometry;
    g.setAttribute('position', new BufferAttribute(pos, 3));
    g.setAttribute('normal', new BufferAttribute(nor, 3));
    g.setAttribute('color', new BufferAttribute(col, 3));
    g.setIndex(new BufferAttribute(idx, 1));
    g.computeBoundingSphere(); g.computeBoundingBox();
  }

  /** Every skirt quad (horizontal normal) of the whole map, positions only. */
  private skirtGeometry(): BufferGeometry {
    const pos: number[] = [];
    for (const d of this.data) {
      for (let q = 0; q < d.indices.length; q += 6) {
        const a = d.indices[q]!;
        if (d.normals[a * 3 + 1] !== 0) continue;
        for (const k of [0, 1, 2, 0, 2, 3]) { const v = a + k; pos.push(d.positions[v * 3]!, d.positions[v * 3 + 1]!, d.positions[v * 3 + 2]!); }
      }
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
    g.computeBoundingSphere();
    return g;
  }

  get meshes(): Mesh[] { return [...this.chunks, this.water]; }
}
