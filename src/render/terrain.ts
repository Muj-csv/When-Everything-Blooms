// Terrain view: one Mesh per 16×16 chunk from world/chunkMesher, plus the sea plane. Kept code.
import { BufferAttribute, BufferGeometry, Group, Mesh, type Material, MeshStandardMaterial, PlaneGeometry } from 'three';
import { chunkCounts, meshChunk } from '../world/chunkMesher';
import { type TileMap, WATER_Y } from '../world/islandMap';

export class TerrainView {
  readonly group = new Group();
  readonly chunks: Mesh[] = [];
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
      mesh.castShadow = true; mesh.receiveShadow = true;
      mesh.matrixAutoUpdate = false;
      this.chunks.push(mesh);
      this.group.add(mesh);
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
    this.builds++;
    this.lastBuildMs = now() - t0;
  }

  get meshes(): Mesh[] { return [...this.chunks, this.water]; }
}
