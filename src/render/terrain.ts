// Terrain view: one Mesh per 16×16 chunk from world/chunkMesher, plus the sea plane. Kept code.
import { BufferAttribute, BufferGeometry, DoubleSide, Group, Mesh, type Material, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry } from 'three';
import { chunkCounts, meshChunk } from '../world/chunkMesher';
import { type TileMap, WATER_Y } from '../world/islandMap';

const SKIRT_SHADOW_MATERIAL = new MeshBasicMaterial({ colorWrite: false, side: DoubleSide });

export class TerrainView {
  readonly group = new Group();
  readonly chunks: Mesh[] = [];
  /** Shadow casters per chunk: the cliff skirts only (flat tops cannot shade anything), on layer 1. */
  readonly shadowChunks: Mesh[] = [];
  readonly water: Mesh;
  /** Count of chunk (re)builds; the release tween must leave it unchanged. */
  builds = 0;
  lastBuildMs = 0;
  private readonly cx: number;

  constructor(private readonly map: TileMap, private readonly material: Material, now: () => number) {
    const { cx, cz } = chunkCounts(map);
    this.cx = cx;
    for (let z = 0; z < cz; z++) for (let x = 0; x < cx; x++) {
      const mesh = new Mesh(new BufferGeometry(), material);
      mesh.name = `terrain-${x}-${z}`;
      mesh.castShadow = false; mesh.receiveShadow = true;
      mesh.matrixAutoUpdate = false;
      this.chunks.push(mesh);
      this.group.add(mesh);
      const sh = new Mesh(new BufferGeometry(), SKIRT_SHADOW_MATERIAL);
      sh.name = `terrain-shadow-${x}-${z}`;
      sh.layers.set(1);
      sh.castShadow = true; sh.receiveShadow = false;
      sh.matrixAutoUpdate = false;
      this.shadowChunks.push(sh);
      this.group.add(sh);
      this.rebuild(x, z, now);
    }
    const sea = new PlaneGeometry(260, 260);
    sea.rotateX(-Math.PI / 2);
    this.water = new Mesh(sea, new MeshStandardMaterial({ color: 0x6fb3bd, roughness: 0.35, metalness: 0 }));
    this.water.name = 'water';
    this.water.position.set(map.width / 2, WATER_Y, map.depth / 2);
    this.water.receiveShadow = true;
    this.water.updateMatrix();
    this.water.matrixAutoUpdate = false;
  }

  /** Rebuild one chunk's geometry (a tile edit calls this for its chunk only). */
  rebuild(x: number, z: number, now: () => number): void {
    const t0 = now();
    const mesh = this.chunks[z * this.cx + x]!;
    const d = meshChunk(this.map, x, z);
    const g = mesh.geometry;
    g.setAttribute('position', new BufferAttribute(d.positions, 3));
    g.setAttribute('normal', new BufferAttribute(d.normals, 3));
    g.setAttribute('color', new BufferAttribute(d.colors, 3));
    g.setIndex(new BufferAttribute(d.indices, 1));
    g.computeBoundingSphere(); g.computeBoundingBox();
    // Skirt quads are the ones with a horizontal normal.
    const skirt: number[] = [];
    for (let q = 0; q < d.indices.length; q += 6) if (d.normals[d.indices[q]! * 3 + 1] === 0) for (let k = 0; k < 6; k++) skirt.push(d.indices[q + k]!);
    const sg = this.shadowChunks[z * this.cx + x]!.geometry;
    sg.setAttribute('position', g.getAttribute('position'));
    sg.setIndex(skirt.length && d.positions.length / 3 > 65535 ? new BufferAttribute(new Uint32Array(skirt), 1) : new BufferAttribute(new Uint16Array(skirt), 1));
    sg.computeBoundingSphere();
    this.builds++;
    this.lastBuildMs = now() - t0;
  }

  get meshes(): Mesh[] { return [...this.chunks, this.water]; }
}
