import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
let seed = 7; export const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647; export const setSeed = s => { seed = s; };
export const rr = (a, b) => a + (b - a) * rnd();

// UV в метрах по доминирующей оси нормали треугольника
export function boxUV(g, meters, rot = 0, off = null) {
  if (g.index) g = g.toNonIndexed(); const p = g.attributes.position, n = g.attributes.normal; const uv = new Float32Array(p.count * 2);
  const ox = off ? off[0] : rnd(), oy = off ? off[1] : rnd();
  for (let i = 0; i < p.count; i += 3) {
    let nx = 0, ny = 0, nz = 0; for (let k = 0; k < 3; k++) { nx += n.getX(i + k); ny += n.getY(i + k); nz += n.getZ(i + k); }
    nx = Math.abs(nx); ny = Math.abs(ny); nz = Math.abs(nz); const ax = nx > ny && nx > nz ? 0 : ny > nz ? 1 : 2;
    for (let k = 0; k < 3; k++) {
      const j = i + k, x = p.getX(j), y = p.getY(j), z = p.getZ(j); let u, v;
      if (ax === 0) { u = z; v = y; } else if (ax === 1) { u = x; v = z; } else { u = x; v = y; }
      if (rot) { const t = u; u = v; v = t; }
      uv[j * 2] = u / meters + ox; uv[j * 2 + 1] = v / meters + oy;
    }
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g;
}

export class Builder {
  constructor() { this.parts = new Map(); this.m = new THREE.Matrix4(); this.stack = []; }
  push(x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, s = 1) {
    this.stack.push(this.m.clone()); this.m.multiply(new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), V(s, s, s))); return this;
  }
  pop() { this.m = this.stack.pop(); return this; }
  add(mat, g, o = {}) {
    const mm = o.meters ?? mat.userData.meters; if (mm && !o.keepUV) g = boxUV(g, mm, o.rot, o.off); else if (g.index) g = g.toNonIndexed();
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    const loc = new THREE.Matrix4().compose(V(o.x || 0, o.y || 0, o.z || 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ')), V(o.sx || 1, o.sy || 1, o.sz || 1));
    g.applyMatrix4(this.m.clone().multiply(loc)); g.morphAttributes = {}; g.clearGroups();
    if (!this.parts.has(mat)) this.parts.set(mat, []); this.parts.get(mat).push(g); return this;
  }
  // центр x,z; y — низ
  box(mat, x, y, z, w, h, d, o = {}) {
    const b = Math.min(o.b ?? .006, w * .45, h * .45, d * .45);
    const g = b > .001 ? new RoundedBoxGeometry(w, h, d, o.seg ?? 1, b) : new THREE.BoxGeometry(w, h, d); return this.add(mat, g, { ...o, x, y: y + h / 2, z });
  }
  cyl(mat, x, y, z, r, h, o = {}) { return this.add(mat, new THREE.CylinderGeometry(o.r2 ?? r, r, h, o.s ?? 20, 1, o.open ?? false), { ...o, x, y: y + (o.mid ? 0 : h / 2), z }); }
  sph(mat, x, y, z, r, o = {}) { return this.add(mat, new THREE.SphereGeometry(r, o.s ?? 20, o.t ?? 14, 0, 6.2832, 0, o.th ?? Math.PI), { ...o, x, y, z }); }
  lathe(mat, x, y, z, pts, o = {}) { return this.add(mat, new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), o.s ?? 24), { ...o, x, y, z }); }
  tor(mat, x, y, z, r, t, o = {}) { return this.add(mat, new THREE.TorusGeometry(r, t, o.t ?? 10, o.s ?? 28, o.arc ?? 6.2832), { ...o, x, y, z }); }
  tube(mat, pts, r, o = {}) { const c = new THREE.CatmullRomCurve3(pts.map(p => V(...p)), false, 'catmullrom', o.tension ?? .5); return this.add(mat, new THREE.TubeGeometry(c, o.n ?? pts.length * 6, r, o.s ?? 8), o); }
  // прямая труба между точками
  rod(mat, a, b, r, o = {}) { const A = V(...a), B = V(...b), d = B.clone().sub(A), L = d.length(); const g = new THREE.CylinderGeometry(r, r, L, o.s ?? 8); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize())); return this.add(mat, g, { ...o, x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, z: (a[2] + b[2]) / 2 }); }
  plane(mat, x, y, z, w, h, o = {}) { return this.add(mat, new THREE.PlaneGeometry(w, h, o.nx ?? 1, o.ny ?? 1), { keepUV: !mat.userData.meters, ...o, x, y, z }); }
  // четырёхугольник стены с нормалью n, в мировых UV
  group(o = {}) {
    const G = new THREE.Group();
    for (const [m, gs] of this.parts) {
      const g = mergeGeometries(gs, false); if (!g) { console.error('merge fail', m); continue; }
      const me = new THREE.Mesh(g, m); const gl = m.userData.glow || m.transparent; me.castShadow = !gl && o.cast !== false; me.receiveShadow = !gl; if (gl) me.userData.glow = !!m.userData.glow; G.add(me);
    }
    this.parts.clear(); return G;
  }
}
