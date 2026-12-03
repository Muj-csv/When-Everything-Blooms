/**
 * S5 tree sheet (docs/reference/s5-art/tree-sheet.html, TREES.md): every nature-pack tree and pine, loaded RAW from
 * the read-only pack route (/packs/<pack>/<model>.glb, lab server only) and drawn in the game's top-down oblique
 * camera (D-041) under the hub day light, on grass, with each model's ground footprint marked. Used to pick which
 * models read best from above. Query: set=trees|pines, labels=0.
 */
import {
  Box3, Color, DirectionalLight, HemisphereLight, type Mesh, MeshStandardMaterial, PCFShadowMap, PlaneGeometry, Mesh as M,
  Scene, Vector3, WebGLRenderer, type Object3D, EdgesGeometry, LineSegments, LineBasicMaterial,
} from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { TopDownCameraRig } from '../../topDownRig';
import { WATER_Y } from '../../../world/islandMap';

const q = new URLSearchParams(location.search);
const SET = q.get('set') ?? 'trees';
const TREES = [
  'tree-01', 'tree-02', 'tree-03', 'tree-04', 'tree-05', 'tree-06', 'tree-07', 'tree-08', 'tree-09',
  'tree-10', 'tree-11', 'tree-12', 'tree-13', 'pack-tree-01', 'pack-tree-02', 'pack-tree-03', 'pack-tree-04', 'tree-trunk',
];
const PINES = ['pine-01', 'pine-02', 'pine-03', 'pine-04', 'pine-05', 'pine-06', 'pine-07', 'pine-08', 'pine-09', 'pine-10', 'pine-11', 'pine-12', 'pine-13', 'pine-14'];
/** Curated game ids (content/assets/curation.json) for the models already in the manifest. */
const IDS: Record<string, string> = {
  'tree-01': 'tree-cypress-a', 'tree-03': 'tree-cypress-b', 'tree-05': 'tree-round-a', 'tree-04': 'tree-round-b',
  'tree-07': 'tree-amber-a', 'tree-08': 'tree-amber-b', 'tree-09': 'tree-amber-c', 'tree-10': 'tree-bare-a',
  'pine-03': 'pine-slim', 'pine-06': 'pine-short', 'pine-10': 'pine-snowcap', 'tree-trunk': 'stump',
};

async function main(): Promise<void> {
  const names = SET === 'pines' ? PINES : TREES;
  const cols = SET === 'pines' ? 7 : 6;
  const dx = 5, dz = 7;
  const renderer = new WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(innerWidth, innerHeight);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = PCFShadowMap;
  document.body.appendChild(renderer.domElement);
  const scene = new Scene();
  scene.background = new Color(0xd7e6e4);
  const rows = Math.ceil(names.length / cols);
  const W = cols * dx, D = rows * dz;
  const ground = new M(new PlaneGeometry(W + 10, D + 10).rotateX(-Math.PI / 2), new MeshStandardMaterial({ color: '#8eba5b', roughness: 1 }));
  ground.position.set(W / 2, 0, D / 2); ground.receiveShadow = true;
  scene.add(ground);
  const hemi = new HemisphereLight(0xe9f1ff, 0x6a6458, 1.25);
  const sun = new DirectionalLight(0xfff0cd, 2.4);
  sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.03;
  const dir = new Vector3(-0.4, 1, 0.55).normalize();
  const c = new Vector3(W / 2, 0, D / 2);
  sun.position.copy(c).addScaledVector(dir, 60); sun.target.position.copy(c);
  const sc = sun.shadow.camera; sc.left = -W; sc.right = W; sc.top = D; sc.bottom = -D; sc.near = 1; sc.far = 150; sc.updateProjectionMatrix();
  scene.add(hemi, sun, sun.target);

  const loader = new GLTFLoader().setDRACOLoader(new DRACOLoader().setDecoderPath('/draco/'));
  const info: Record<string, unknown> = {};
  await Promise.all(names.map(async (n, k) => {
    const gltf = await loader.loadAsync(`/packs/nature/${n}.glb`);
    const root: Object3D = gltf.scene;
    let tris = 0;
    root.traverse((o) => {
      const m = o as Mesh;
      if (!m.isMesh) return;
      m.castShadow = true; m.receiveShadow = true;
      const g = m.geometry;
      tris += (g.index ? g.index.count : g.getAttribute('position').count) / 3;
    });
    const box = new Box3().setFromObject(root);
    const x = (k % cols) * dx + dx / 2, z = Math.floor(k / cols) * dz + dz - 1.5;
    root.position.set(x - (box.min.x + box.max.x) / 2, -box.min.y, z - (box.min.z + box.max.z) / 2);
    scene.add(root);
    const fb = new Box3().setFromObject(root);
    // footprint outline on the ground
    const fp = new LineSegments(new EdgesGeometry(new PlaneGeometry(fb.max.x - fb.min.x, fb.max.z - fb.min.z).rotateX(-Math.PI / 2)), new LineBasicMaterial({ color: '#3a2a3f' }));
    fp.position.set((fb.min.x + fb.max.x) / 2, 0.02, (fb.min.z + fb.max.z) / 2);
    scene.add(fp);
    const size = fb.getSize(new Vector3());
    info[n] = { id: IDS[n] ?? null, size: [size.x, size.y, size.z].map((v) => Math.round(v * 100) / 100), tris };
    if (q.get('labels') !== '0') {
      const el = document.createElement('span');
      el.className = 'pill';
      el.textContent = `${n}${IDS[n] ? ` (${IDS[n]})` : ''} · ${size.y.toFixed(1)} m`;
      document.body.appendChild(el);
      (el as HTMLElement & { at: Vector3 }).at = new Vector3(x, 0, z + 0.9);
    }
  }));
  const rig = new TopDownCameraRig({ k: 1, touch: false, bounds: { minX: -50, minZ: -50, maxX: 150, maxZ: 150 }, groundY: WATER_Y, zoomIndex: 2 });
  rig.setViewport(innerWidth, innerHeight);
  rig.setZoomIndex(2);
  rig.snapTo(W / 2, 0, D / 2 - 1);
  renderer.shadowMap.needsUpdate = true;
  renderer.render(scene, rig.camera);
  for (const el of document.querySelectorAll<HTMLElement & { at: Vector3 }>('.pill')) {
    const v = el.at.clone().project(rig.camera);
    el.style.left = `${(v.x * 0.5 + 0.5) * innerWidth}px`;
    el.style.top = `${(-v.y * 0.5 + 0.5) * innerHeight}px`;
  }
  (window as unknown as { __lab: unknown }).__lab = { ready: true, stats: { draws: renderer.info.render.calls, triangles: renderer.info.render.triangles, models: info } };
}

main().catch((e) => { console.error(e); document.body.textContent = String(e); });
