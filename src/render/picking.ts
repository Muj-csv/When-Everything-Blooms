// Picking: screen point → camera ray → grid pick (world/pick.ts). The same code serves any projection.
import { type Camera, type Object3D, Raycaster, Vector2, Vector3 } from 'three';
import { type TileMap } from '../world/islandMap';
import { pickTile, type PickResult } from '../world/pick';

const ray = new Raycaster();
const ndc = new Vector2();
const tmp = new Vector3();

export function clientToNdc(el: HTMLElement, clientX: number, clientY: number, out = ndc): Vector2 {
  const r = el.getBoundingClientRect();
  return out.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
}

/** Grid pick from NDC. Allocation-free apart from the result object. */
export function pickNdc(m: TileMap, camera: Camera, x: number, y: number): PickResult | null {
  ray.setFromCamera(ndc.set(x, y), camera);
  const o = ray.ray.origin, d = ray.ray.direction;
  return pickTile(m, o.x, o.y, o.z, d.x, d.y, d.z);
}

/** Ground truth for the tap test: raycast the rendered terrain meshes; side faces belong to the tile behind them. */
export function meshTruth(meshes: Object3D[], camera: Camera, x: number, y: number): { x: number; z: number } | null {
  ray.setFromCamera(ndc.set(x, y), camera);
  const hit = ray.intersectObjects(meshes, false)[0];
  if (!hit) return null;
  tmp.copy(hit.point);
  if (hit.face) tmp.addScaledVector(hit.face.normal, -0.002); // terrain chunks have identity transforms
  return { x: Math.floor(tmp.x), z: Math.floor(tmp.z) };
}
