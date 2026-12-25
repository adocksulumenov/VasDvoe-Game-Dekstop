// Запекание непрямого света: сетка зондов в каждой комнате -> SH L1 в одной 3D-текстуре.
import * as THREE from 'three';
import { U, MAXR } from './materials.js';

const T = 16;
export function initGI(rooms) {
  let W = 0, H = 0, D = 0; const probes = [];
  rooms.forEach((r, i) => {
    const s = r.max.clone().sub(r.min); const g = [Math.max(2, Math.round(s.x / 1.25)), 2, Math.max(2, Math.round(s.z / 1.25))]; r.g = g; r.z0 = D;
    U.uRMin.value[i].copy(r.min); U.uRMax.value[i].copy(r.max); U.uRGrid.value[i].set(g[0], g[1], g[2], D);
    for (let z = 0; z < g[2]; z++) for (let y = 0; y < g[1]; y++) for (let x = 0; x < g[0]; x++)
      probes.push({ r: i, x, y, z: D + z, p: new THREE.Vector3(r.min.x + s.x * (x + .5) / g[0], r.min.y + s.y * (y + .5) / g[1], r.min.z + s.z * (z + .5) / g[2]) });
    W = Math.max(W, g[0]); H = Math.max(H, g[1]); D += g[2];
  });
  const data = new Uint16Array(W * 3 * H * 2 * D * 4);
  const tex = new THREE.Data3DTexture(data, W * 3, H * 2, D); tex.format = THREE.RGBAFormat; tex.type = THREE.HalfFloatType; tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.needsUpdate = true;
  U.uGI.value = tex; U.uGISize.value.set(W * 3, H * 2, D);
  return { W, H, D, probes, data, tex };
}

const F = [[[1, 0, 0], [0, -1, 0]], [[-1, 0, 0], [0, -1, 0]], [[0, 1, 0], [0, 0, 1]], [[0, -1, 0], [0, 0, -1]], [[0, 0, 1], [0, -1, 0]], [[0, 0, -1], [0, -1, 0]]];
// state: 0 — лампы, 1 — свет из окон
export async function bakeGI(renderer, scene, gi, state, bounces, setup) {
  const cols = 16, rows = Math.ceil(gi.probes.length / cols); const w = cols * 6 * T, h = rows * T;
  const rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  const cam = new THREE.PerspectiveCamera(90, 1, .03, 40); const buf = new Float32Array(w * h * 4); const restore = setup(state); const lg = U.uLampGain.value; U.uLampGain.value = 1;
  const au = renderer.shadowMap.autoUpdate; rt.scissorTest = true;
  for (let b = 0; b < bounces; b++) {
    U.uGIOn.value = b ? 1 : 0;
    gi.probes.forEach((p, i) => {
      const cx = i % cols, cy = (i / cols) | 0; cam.position.copy(p.p);
      for (let f = 0; f < 6; f++) {
        cam.up.set(...F[f][1]); cam.lookAt(p.p.x + F[f][0][0], p.p.y + F[f][0][1], p.p.z + F[f][0][2]); cam.updateMatrixWorld();
        rt.viewport.set((cx * 6 + f) * T, cy * T, T, T); rt.scissor.copy(rt.viewport); renderer.setRenderTarget(rt); renderer.render(scene, cam); renderer.shadowMap.autoUpdate = false;
      }
    });
    renderer.shadowMap.autoUpdate = au;
    renderer.readRenderTargetPixels(rt, 0, 0, w, h, buf);
    const inv = new THREE.Matrix4(), v = new THREE.Vector3(); const mats = F.map(([d, u]) => { cam.position.set(0, 0, 0); cam.up.set(...u); cam.lookAt(...d); cam.updateMatrixWorld(); return cam.matrixWorld.clone(); });
    gi.probes.forEach((p, i) => {
      const cx = i % cols, cy = (i / cols) | 0; const c = new Float32Array(12); let tw = 0;
      for (let f = 0; f < 6; f++) for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
        const a = (x + .5) / T * 2 - 1, bb = (y + .5) / T * 2 - 1; const q = 1 + a * a + bb * bb, wt = 4 / (Math.sqrt(q) * q); v.set(a, bb, -1).normalize().transformDirection(mats[f]); tw += wt;
        const k = ((cy * T + y) * w + (cx * 6 + f) * T + x) * 4;
        for (let ch = 0; ch < 3; ch++) { const L = Math.min(buf[k + ch], 12) * wt; c[ch * 4] += L * .282095; c[ch * 4 + 1] += L * .488603 * v.y; c[ch * 4 + 2] += L * .488603 * v.z; c[ch * 4 + 3] += L * .488603 * v.x; }
      }
      const n = 4 * Math.PI / tw;
      for (let ch = 0; ch < 3; ch++) { const o = (p.z * gi.W * 3 * gi.H * 2 + (p.y + state * gi.H) * gi.W * 3 + p.x + ch * gi.W) * 4; for (let j = 0; j < 4; j++) gi.data[o + j] = THREE.DataUtils.toHalfFloat(c[ch * 4 + j] * n); }
    });
    gi.tex.needsUpdate = true; await new Promise(r => setTimeout(r));
  }
  restore(); U.uLampGain.value = lg; U.uGIOn.value = 1; rt.dispose(); renderer.setRenderTarget(null);
}
