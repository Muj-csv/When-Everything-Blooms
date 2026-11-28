// ?bench (ARCHITECTURE §17): a scripted camera path over the densest part of the slice for N seconds, then
// frame-time percentiles, renderer.info per labelled bucket, program count and heap. JSON goes to the console
// (one `ISLA_BENCH {...}` line) and to a small overlay with a copy button.
import type { Camera, Object3D, Scene, WebGLRenderer } from 'three';
import { percentile, round, showOverlay } from './overlay';

/** dt = raw rAF delta (unclamped), cpu = update + render submission, occ = occlusion update CPU. */
export interface FrameSample { t: number; dt: number; cpu: number; occ: number; calls: number; tris: number }

export interface BenchHost {
  renderer: WebGLRenderer;
  scene: Scene;
  camera: Camera;
  label: string;
  config: Record<string, unknown>;
  setPath(fn: ((tSec: number) => { x: number; z: number }) | null): void;
  onFrame(fn: (s: FrameSample) => void): () => void;
  buckets(): Record<string, Object3D[]>;
  /** Render one frame with a shadow-map refresh; returns renderer.info.render.calls of that frame. */
  renderWithShadow(): { calls: number; tris: number };
  renderPlain(): { calls: number; tris: number };
  extra(): Record<string, unknown>;
}

export interface BenchResult {
  kind: 'isla-bench'; label: string; build: string; when: string; seconds: number; frames: number;
  device: Record<string, unknown>; config: Record<string, unknown>;
  frameMs: { p50: number; p95: number; p99: number; max: number };
  cpuMs: { p50: number; p95: number };
  occlusionCpuMs: { p50: number; p95: number; max: number };
  plainFrame: { calls: number; tris: number };
  steady: { callsMedian: number; callsMax: number; trisMedian: number; trisMax: number };
  /** The 5 frames with the most triangles and the 5 with the most draws (ms since bench start, focus). */
  worstFrames: { tris: { t: number; calls: number; tris: number }[]; calls: { t: number; calls: number; tris: number }[] };
  shadowRefitFrame: { calls: number; tris: number };
  buckets: Record<string, { calls: number; tris: number }>;
  programs: number; heapMB: number | null;
  extra: Record<string, unknown>;
}

function gpuString(r: WebGLRenderer): string {
  const gl = r.getContext();
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  return ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : String(gl.getParameter(gl.RENDERER));
}

export async function runBench(host: BenchHost, seconds = 20): Promise<BenchResult> {
  const samples: FrameSample[] = [];
  // Loop around the village green, farm and cottage (the densest 0.3 slice ground), one lap per 10 s.
  host.setPath((t) => {
    const a = (t / 10) * Math.PI * 2;
    return { x: 38 + Math.cos(a) * 9, z: 37 + Math.sin(a) * 6 };
  });
  const off = host.onFrame((s) => samples.push(s));
  await new Promise((r) => setTimeout(r, 500)); // settle
  samples.length = 0;
  await new Promise((r) => setTimeout(r, seconds * 1000));
  off();
  host.setPath(null);

  // Per-bucket draws at the final pose: only that bucket visible, no shadow pass.
  const buckets = host.buckets();
  const all = Object.values(buckets).flat();
  const vis = new Map(all.map((o) => [o, o.visible]));
  const out: Record<string, { calls: number; tris: number }> = {};
  for (const [name, objs] of Object.entries(buckets)) {
    for (const o of all) o.visible = false;
    for (const o of objs) o.visible = vis.get(o) ?? true;
    out[name] = host.renderPlain();
  }
  for (const [o, v] of vis) o.visible = v;
  const plain = host.renderPlain();
  const shadow = host.renderWithShadow();
  out['shadow-pass (refit frames only)'] = { calls: shadow.calls - plain.calls, tris: shadow.tris - plain.tris };

  const t0 = samples[0]?.t ?? 0;
  const brief = (s: FrameSample) => ({ t: Math.round(s.t - t0), calls: s.calls, tris: s.tris });
  const worstFrames = {
    tris: [...samples].sort((a, b) => b.tris - a.tris).slice(0, 5).map(brief),
    calls: [...samples].sort((a, b) => b.calls - a.calls).slice(0, 5).map(brief),
  };
  const dts = samples.map((s) => s.dt).sort((a, b) => a - b);
  const cpus = samples.map((s) => s.cpu).sort((a, b) => a - b);
  const occs = samples.map((s) => s.occ).sort((a, b) => a - b);
  const calls = samples.map((s) => s.calls).sort((a, b) => a - b);
  const tris = samples.map((s) => s.tris).sort((a, b) => a - b);
  const mem = (performance as unknown as { memory?: { usedJSHeapSize: number } }).memory;
  const r = host.renderer;
  const result: BenchResult = {
    kind: 'isla-bench', label: host.label, build: __BUILD__, when: new Date().toISOString(), seconds, frames: samples.length,
    device: {
      ua: navigator.userAgent, gpu: gpuString(r), dpr: window.devicePixelRatio, pixelRatioUsed: r.getPixelRatio(),
      canvas: [r.domElement.width, r.domElement.height], screen: [screen.width, screen.height],
    },
    config: host.config,
    frameMs: { p50: round(percentile(dts, 50)), p95: round(percentile(dts, 95)), p99: round(percentile(dts, 99)), max: round(dts[dts.length - 1] ?? NaN) },
    cpuMs: { p50: round(percentile(cpus, 50)), p95: round(percentile(cpus, 95)) },
    occlusionCpuMs: { p50: round(percentile(occs, 50), 3), p95: round(percentile(occs, 95), 3), max: round(occs[occs.length - 1] ?? NaN, 3) },
    plainFrame: plain,
    steady: { callsMedian: percentile(calls, 50), callsMax: calls[calls.length - 1] ?? 0, trisMedian: percentile(tris, 50), trisMax: tris[tris.length - 1] ?? 0 },
    worstFrames,
    shadowRefitFrame: shadow,
    buckets: out,
    programs: r.info.programs?.length ?? -1,
    heapMB: mem ? round(mem.usedJSHeapSize / 1048576, 1) : null,
    extra: host.extra(),
  };
  console.log('ISLA_BENCH ' + JSON.stringify(result));
  showOverlay(`?bench · ${result.label}`, [
    `frames ${result.frames} in ${seconds}s · frame p50 ${result.frameMs.p50} / p95 ${result.frameMs.p95} ms`,
    `cpu p50 ${result.cpuMs.p50} / p95 ${result.cpuMs.p95} ms`,
    `draws: frame w/o shadow refit ${plain.calls} · with refit ${shadow.calls} · bench median ${result.steady.callsMedian}`,
    `occlusion cpu p95 ${result.occlusionCpuMs.p95} ms`,
    `tris median ${result.steady.trisMedian} · programs ${result.programs} · heap ${result.heapMB ?? 'n/a'} MB`,
    ...Object.entries(out).map(([k, v]) => `  ${k}: ${v.calls} draws, ${v.tris} tris`),
  ], result);
  return result;
}
