// Лепка персонажей: SDF -> surface nets. Меховая оторочка — тысячи волосков.
import * as THREE from 'three';
import { boxUV, rnd, rr } from './geo.js';
import { mat, flat, glow } from './materials.js';

const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
const smax = (a, b, k) => -smin(-a, -b, k);
const len = Math.hypot;
export const cone = (a, b, r1, r2) => { const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], L = bx * bx + by * by + bz * bz; return (x, y, z) => { const px = x - a[0], py = y - a[1], pz = z - a[2]; let t = (px * bx + py * by + pz * bz) / L; t = t < 0 ? 0 : t > 1 ? 1 : t; return len(px - bx * t, py - by * t, pz - bz * t) - (r1 + (r2 - r1) * t); }; };
export const ball = (c, r, s = [1, 1, 1]) => (x, y, z) => { const a = (x - c[0]) / s[0], b = (y - c[1]) / s[1], d = (z - c[2]) / s[2]; return (len(a, b, d) - r) * Math.min(...s); };
export const uni = (k, ...f) => (x, y, z) => { let d = f[0](x, y, z); for (let i = 1; i < f.length; i++) d = smin(d, f[i](x, y, z), k); return d; };
export const cut = (a, b, k = .02) => (x, y, z) => smax(a(x, y, z), -b(x, y, z), k);
export const quilt = (f, n = 13, amp = .013, cx = 0, cz = 0) => (x, y, z) => { const d = f(x, y, z); if (d > .05) return d; const a = Math.atan2(z - cz, x - cx) * n / 2; const g = Math.pow(Math.abs(Math.sin(a)), .55); return d - amp * (g - .5) - .006 * Math.sin(y * 21 + Math.sin(a * 2 + x * 6) * 1.7) - .004 * Math.sin(y * 47 + x * 13 + z * 11); };
export const folds = (f, amp = .010, fy = 24) => (x, y, z) => { const d = f(x, y, z); if (d > .06) return d; const n = Math.sin(y * fy + Math.sin(x * 9 + z * 7) * 2.4 + Math.sin(y * 7 + x * 5) * 1.5); return d - amp * n * Math.abs(n) - amp * .5 * Math.sin(x * 31 + y * 17 + Math.sin(z * 23) * 2); };

export function mesh(f, min, max, h) {
  const nx = Math.ceil((max[0] - min[0]) / h) + 1, ny = Math.ceil((max[1] - min[1]) / h) + 1, nz = Math.ceil((max[2] - min[2]) / h) + 1;
  const g = new Float32Array(nx * ny * nz); let k = 0; for (let z = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) g[k++] = f(min[0] + x * h, min[1] + y * h, min[2] + z * h);
  const id = new Int32Array(nx * ny * nz).fill(-1), pos = [], idx = []; const I = (x, y, z) => x + nx * (y + ny * z);
  for (let z = 0; z < nz - 1; z++) for (let y = 0; y < ny - 1; y++) for (let x = 0; x < nx - 1; x++) {
    let m = 0; const c = []; for (let i = 0; i < 8; i++) { const v = g[I(x + (i & 1), y + (i >> 1 & 1), z + (i >> 2))]; c.push(v); if (v < 0) m |= 1 << i; } if (m === 0 || m === 255) continue;
    let sx = 0, sy = 0, sz = 0, n = 0; for (let a = 0; a < 8; a++) for (let e = 0; e < 3; e++) { const b = a | 1 << e; if (b === a) continue; if ((c[a] < 0) === (c[b] < 0)) continue; const t = c[a] / (c[a] - c[b]); sx += (a & 1) + (e === 0 ? t : 0); sy += (a >> 1 & 1) + (e === 1 ? t : 0); sz += (a >> 2) + (e === 2 ? t : 0); n++; }
    id[I(x, y, z)] = pos.length / 3; pos.push(min[0] + (x + sx / n) * h, min[1] + (y + sy / n) * h, min[2] + (z + sz / n) * h);
  }
  const quad = (a, b, c, d, fl) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; fl ? idx.push(a, c, b, a, d, c) : idx.push(a, b, c, a, c, d); };
  for (let z = 1; z < nz - 1; z++) for (let y = 1; y < ny - 1; y++) for (let x = 1; x < nx - 1; x++) {
    const v = g[I(x, y, z)] < 0;
    if (v !== g[I(x + 1, y, z)] < 0) quad(id[I(x, y - 1, z - 1)], id[I(x, y, z - 1)], id[I(x, y, z)], id[I(x, y - 1, z)], !v);
    if (v !== g[I(x, y + 1, z)] < 0) quad(id[I(x - 1, y, z - 1)], id[I(x - 1, y, z)], id[I(x, y, z)], id[I(x, y, z - 1)], !v);
    if (v !== g[I(x, y, z + 1)] < 0) quad(id[I(x - 1, y - 1, z)], id[I(x, y - 1, z)], id[I(x, y, z)], id[I(x - 1, y, z)], !v);
  }
  const P = new Float32Array(pos), N = new Float32Array(pos.length), e = h * .6;
  for (let i = 0; i < P.length; i += 3) { const x = P[i], y = P[i + 1], z = P[i + 2]; const a = f(x + e, y, z) - f(x - e, y, z), b = f(x, y + e, z) - f(x, y - e, z), c = f(x, y, z + e) - f(x, y, z - e), l = len(a, b, c) || 1; N[i] = a / l; N[i + 1] = b / l; N[i + 2] = c / l; }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.BufferAttribute(N, 3)); G.setIndex(idx); return G;
}
const M = (g, m, meters) => { const o = new THREE.Mesh(boxUV(g, meters ?? m.userData.meters ?? 1), m); o.castShadow = o.receiveShadow = true; return o; };

// волоски вдоль кривой: pts(t)->[pos,outward]
export function fur(fn, n, L, m, width = .004) {
  const pos = [], nor = [], uv = []; const s = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), mid = new THREE.Vector3(), tip = new THREE.Vector3(), nn = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    const [p, d] = fn(rnd()); const l = L * rr(.55, 1.15); d.x += rr(-.5, .5); d.y += rr(-.5, .5); d.z += rr(-.5, .5); d.normalize(); p.x += rr(-.012, .012); p.y += rr(-.012, .012); p.z += rr(-.012, .012);
    s.set(rr(-1, 1), rr(-1, 1), rr(-1, 1)).cross(d).normalize().multiplyScalar(width * rr(.6, 1.3)); a.copy(p).add(s); b.copy(p).sub(s); mid.copy(p).addScaledVector(d, l * .6); tip.copy(p).addScaledVector(d, l); tip.y -= l * .28; tip.x += rr(-.2, .2) * l; nn.copy(d);
    const m1 = mid.clone().addScaledVector(s, .6), m2 = mid.clone().addScaledVector(s, -.6);
    for (const q of [a, b, m1, b, m2, m1, m1, m2, tip]) { pos.push(q.x, q.y, q.z); nor.push(nn.x, nn.y, nn.z); uv.push(0, 0); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const o = new THREE.Mesh(g, m); o.castShadow = true; o.receiveShadow = true; return o;
}
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const ring = (c, rx, ry, tilt, out = .5) => t => { const a = t * 6.2832; const y = Math.sin(a) * ry, x = Math.cos(a) * rx; const ct = Math.cos(tilt), st = Math.sin(tilt); return [V3(c[0] + x, c[1] + y * ct, c[2] + y * st), V3(Math.cos(a) * out, Math.sin(a) * out, .55)]; };

export function bodyMats(color, frosted) {
  const s = frosted ? { snowTop: .60, noFrost: 1 } : { noFrost: 1 };
  return { parka: mat('cloth', { color, n: 1.2, ...s }), pants: mat('cloth', { color: 0x4a4640, ...s }), boot: mat('felt', { color: 0x77706a, ...s }), mitt: mat('felt', { color: 0x5b4330, ...s }), fur: flat(frosted ? 0xb9c2cc : 0x6d5a44, { side: THREE.DoubleSide, rough: .9, noFrost: 1 }), scarf: mat('felt', { color: frosted ? 0x8a8f98 : 0x34302c, ...s }), dark: mat('felt', { color: 0x15130f }), strap: mat('cloth', { color: 0x1b1815, ...s }) };
}
function hoodGroup(m, o = {}) {
  const G = new THREE.Group();
  const outer = uni(.07, ball([0, .035, -.035], .175, [1.0, 1.14, 1.10]), cone([0, .03, .0], [0, .012, .085], .160, .142), ball([0, -.15, -.02], .175, [1.2, .62, 1])); const inner = uni(.03, cone([0, .012, .03], [0, .0, .40], .112, .150));
  G.add(M(mesh(folds(cut(outer, inner, .025), .006, 26), [-.32, -.33, -.32], [.32, .30, .34], .013), m.parka));
  G.add(M(mesh(o.face ? uni(.03, ball([0, -.005, .005], .104, [1, 1.25, 1.0]), cone([0, .01, .105], [0, -.028, .122], .012, .019), ball([0, .045, .085], .03, [2, .5, .6])) : folds(uni(.05, ball([0, -.005, .0], .110, [1, 1.22, 1.02]), ball([0, -.055, .055], .062, [1.05, .9, 1])), .004, 70), [-.17, -.2, -.17], [.17, .18, .18], .010), o.face ?? m.dark));
  G.add(M(mesh(folds(uni(.04, ball([0, -.165, .02], .135, [1.12, .52, 1.0]), ball([0, -.155, .085], .07, [1.4, .7, 1])), .009, 75), [-.24, -.30, -.2], [.24, -.04, .22], .012), m.scarf));
  G.add(fur(ring([0, .012, .195], .122, .146, -.12, .9), 5200, .062, m.fur, .0013)); G.add(fur(ring([0, .012, .180], .136, .160, -.12, 1.5), 4200, .058, m.fur, .0013));
  if (o.goggles !== false) {
    const lens = new THREE.MeshStandardMaterial({ color: 0x1a0d04, roughness: .05, metalness: .55, emissive: 0x3a1500, emissiveIntensity: .03 });
    const gx = (r, d) => mesh(cut(uni(.03, cone([-.045, .03, .062], [.045, .03, .062], r, r)), ball([0, .03, -.02], .108 - d, [1, 1.2, 1])), [-.13, -.06, -.02], [.13, .12, .15], .007);
    G.add(M(gx(.050, .012), m.strap)); const l = M(mesh(cone([-.044, .03, .078], [.044, .03, .078], .040, .040), [-.12, -.03, .03], [.12, .09, .14], .006), lens, 1); G.add(l);
    const st = new THREE.Mesh(new THREE.TorusGeometry(.114, .013, 8, 32), m.strap); st.rotation.x = Math.PI / 2; st.position.set(0, .03, -.004); st.scale.set(1, 1.0, 1.8); G.add(st);
  }
  return G;
}
// Лампа-прожектор в руке
export function handLamp() {
  const G = new THREE.Group(); const b = flat(0x2c2f2c, { rough: .45, metal: .6 }), c = mat('paintMetal', { color: 0x5a6250 });
  const add = (g, m, x, y, z, rx = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.x = rx; o.castShadow = true; G.add(o); return o; };
  add(new THREE.BoxGeometry(.1, .15, .11), c, 0, -.13, 0); add(new THREE.CylinderGeometry(.062, .046, .08, 24), b, 0, -.10, .09, Math.PI / 2); add(new THREE.TorusGeometry(.055, .008, 8, 16, 3.1416), b, 0, -.055, 0);
  const lens = add(new THREE.CircleGeometry(.054, 24), new THREE.MeshBasicMaterial({ color: 0xffffff }), 0, -.10, .132); lens.castShadow = false; lens.userData.glow = true; G.userData.lens = lens; return G;
}

export function walker(color) {
  const m = bodyMats(color, false), root = new THREE.Group(), hips = new THREE.Group(); root.add(hips);
  const torso = uni(.16, cone([0, .62, 0], [0, 1.32, -.01], .270, .205), cone([-.17, 1.41, -.015], [.17, 1.41, -.015], .105, .105), cone([0, 1.40, 0], [0, 1.52, .0], .14, .12));
  hips.add(M(mesh(cut(quilt(torso, 16, .015), ball([0, .30, 0], .235, [1, 1, 1])), [-.42, .32, -.42], [.42, 1.68, .42], .0145), m.parka)); hips.add(fur(t => { const a = t * 6.283; return [V3(Math.cos(a) * .262, .47, Math.sin(a) * .262), V3(Math.cos(a) * .6, -.8, Math.sin(a) * .6)]; }, 1500, .06, m.fur, .0022));
  const belt = new THREE.Mesh(new THREE.TorusGeometry(.250, .02, 8, 36), m.strap); belt.rotation.x = Math.PI / 2; belt.scale.z = 1.3; belt.position.y = 1.0; hips.add(belt);
  { const pl = (x, y, w, h, z, rx = 0) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, .018), m.strap); o.position.set(x, y, z); o.rotation.x = rx; o.castShadow = true; hips.add(o); return o; }; pl(0, 1.16, .045, .34, .243, -.05); pl(0, .72, .045, .42, .272, -.03); const bk = new THREE.Mesh(new THREE.BoxGeometry(.07, .055, .02), mat('steel', { metal: .8 })); bk.position.set(0, 1.0, .275); hips.add(bk); for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(.15, .16, .03), m.parka); p.position.set(.15 * s, .80, .222); p.rotation.y = .50 * s; p.castShadow = true; hips.add(p); const f = new THREE.Mesh(new THREE.BoxGeometry(.16, .05, .036), m.strap); f.position.set(.15 * s, .875, .222); f.rotation.y = .50 * s; hips.add(f); } }
  const hood = hoodGroup(m); hood.position.set(0, 1.685, .015); hips.add(hood);
  const limb = (x, y, parts, min, max) => { const g = new THREE.Group(); g.position.set(x, y, 0); for (const [f, mm] of parts) g.add(M(mesh(f, min, max, .015), mm)); return g; };
  const leg = s => limb(.115 * s, .82, [[folds(uni(.04, cone([0, .02, 0], [0, -.42, .01], .125, .098)), .010, 34), m.pants], [folds(uni(.04, cone([0, -.40, 0], [0, -.70, 0], .102, .088), cone([0, -.745, 0], [0, -.755, .13], .075, .068)), .004, 40), m.boot]], [-.2, -.86, -.2], [.2, .18, .28]);
  const L = leg(-1), R = leg(1); root.add(L, R);
  const arm = (s, bend) => { const g = limb(.245 * s, 1.41, [[folds(uni(.09, cone([-.04 * s, .0, -.01], [.03 * s, -.29, 0], .100, .090), cone([.03 * s, -.29, 0], bend, .090, .076)), .009, 58), m.parka], [uni(.03, cone(bend, [bend[0], bend[1] - .06, bend[2] + .05], .056, .062), cone([bend[0] - .04 * s, bend[1] - .01, bend[2] + .04], [bend[0] - .06 * s, bend[1] - .05, bend[2] + .07], .026, .024)), m.mitt]], [-.25, -.75, -.2], [.25, .15, .45]);
    g.add(fur(t => { const a = t * 6.283; return [V3(bend[0] + Math.cos(a) * .072, bend[1] + .02, bend[2] + Math.sin(a) * .06), V3(Math.cos(a), -.2, Math.sin(a))]; }, 500, .04, m.fur, .002)); return g; };
  const AL = arm(-1, [-.03, -.56, .06]), AR = arm(1, [.0, -.40, .24]); hips.add(AL, AR); AL.rotation.z = -.12; AR.rotation.z = .05;
  const lamp = handLamp(); lamp.position.set(0, -.44, .33); AR.add(lamp);
  root.userData = { hips, hood, L, R, AL, AR, lamp };
  return root;
}

// Сидит, обхватив голову (Илья в конце)
export function crouched(color) {
  const m = bodyMats(color, false), G = new THREE.Group();
  const tor = uni(.10, cone([0, .20, -.05], [0, .62, .05], .235, .20), cone([-.12, .72, .08], [.12, .72, .08], .13, .13)); G.add(M(mesh(quilt(tor, 15, .013), [-.42, -.05, -.42], [.42, 1.0, .42], .017), m.parka));
  for (const s of [-1, 1]) {
    G.add(M(mesh(folds(uni(.04, cone([.12 * s, .16, .05], [.15 * s, .50, .36], .12, .10), cone([.15 * s, .50, .36], [.14 * s, .22, .44], .10, .088)), .009, 34), [-.42, -.05, -.2], [.42, .7, .7], .016), m.pants));
    G.add(M(mesh(uni(.04, cone([.14 * s, .30, .43], [.14 * s, .08, .46], .098, .085), cone([.14 * s, .06, .46], [.15 * s, .055, .60], .07, .062)), [-.35, -.05, .2], [.35, .5, .8], .015), m.boot));
    G.add(M(mesh(folds(uni(.05, cone([.24 * s, .72, .08], [.33 * s, .58, .36], .10, .088), cone([.33 * s, .58, .36], [.17 * s, .88, .27], .085, .07)), .010, 36), [-.55, .3, -.2], [.55, 1.1, .6], .016), m.parka));
    G.add(M(mesh(uni(.03, cone([.17 * s, .88, .27], [.10 * s, .985, .20], .058, .06)), [-.4, .7, .0], [.4, 1.15, .45], .013), m.mitt));
  }
  const h = hoodGroup(m, {}); h.position.set(0, .86, .16); h.rotation.x = .75; G.add(h); G.userData = { hood: h }; return G;
}
// Замёрзший у порога: сидит, привалившись, одна рука поднята к двери
export function frozen(color) {
  const m = bodyMats(color, true), G = new THREE.Group();
  const tor = uni(.10, cone([0, .18, 0], [0, .62, .09], .24, .205), cone([-.13, .72, .11], [.13, .74, .11], .13, .13), cone([-.25, .03, .0], [.25, .03, .1], .13, .15)); G.add(M(mesh(quilt(tor, 15, .013), [-.55, -.1, -.45], [.55, 1.02, .5], .017), m.parka));
  for (const s of [-1, 1]) { G.add(M(mesh(folds(uni(.04, cone([.12 * s, .14, .05], [.20 * s, .12, .42], .12, .10), cone([.20 * s, .12, .42], [.10 * s, .09, .10], .10, .085)), .008, 34), [-.45, -.1, -.3], [.45, .35, .65], .016), m.pants)); G.add(M(mesh(uni(.04, cone([.17 * s, .08, -.08], [.18 * s, .07, -.32], .09, .072)), [-.4, -.1, -.5], [.4, .3, .2], .016), m.boot)); }
  G.add(M(mesh(folds(uni(.05, cone([.24, .74, .11], [.33, .90, .30], .10, .088), cone([.33, .90, .30], [.21, 1.13, .43], .085, .07)), .009, 36), [-.1, .5, -.1], [.6, 1.3, .65], .015), m.parka));
  G.add(M(mesh(uni(.03, cone([.21, 1.13, .43], [.18, 1.20, .47], .06, .056), cone([.15, 1.14, .46], [.12, 1.18, .47], .025, .022)), [0, 1.0, .3], [.4, 1.35, .6], .012), m.mitt));
  G.add(M(mesh(folds(uni(.05, cone([-.24, .72, .11], [-.33, .42, .20], .10, .088), cone([-.33, .42, .20], [-.18, .24, .38], .085, .07)), .009, 36), [-.6, .1, -.1], [.0, .9, .6], .015), m.parka)); G.add(M(mesh(uni(.03, cone([-.18, .24, .38], [-.12, .21, .42], .06, .058)), [-.35, .05, .2], [.1, .4, .6], .013), m.mitt));
  const h = hoodGroup(m, { goggles: false }); h.position.set(-.02, .875, .235); h.rotation.set(.98, .10, -.14); G.add(h); return G;
}
// Рукавица игрока, держащая фонарь
export function hand(color) {
  const m = bodyMats(color, false), G = new THREE.Group();
  G.add(M(mesh(uni(.022, cone([-.035, 0, 0], [.035, 0, 0], .036, .036), cone([-.03, .0, .03], [.03, 0, .035], .034, .032), cone([.055, .01, -.01], [.02, .038, -.045], .021, .018)), [-.12, -.09, -.12], [.13, .1, .12], .008), m.mitt));
  G.add(M(mesh(folds(cone([.012, -.02, .055], [.13, -.26, .27], .052, .078), .006, 46), [-.12, -.42, -.03], [.28, .1, .42], .013), m.parka));
  G.add(fur(t => { const a = t * 6.283; return [V3(.020 + Math.cos(a) * .050, -.030 + Math.sin(a) * .046, .058 + Math.sin(a) * .022), V3(Math.cos(a) * .7, Math.sin(a) * .7 + .2, -.7)]; }, 900, .026, m.fur, .0012)); return G;
}
export function kerosene() {
  const G = new THREE.Group(), met = mat('paintMetal', { color: 0x8a2d18, rough: .9, metal: .25 }), st = mat('steel', { metal: .8, color: 0x99938a }); const add = (g, m, y = 0, sh = true) => { const o = new THREE.Mesh(g, m); o.position.y = y; o.castShadow = sh; G.add(o); return o; };
  const L = p => new THREE.LatheGeometry(p.map(q => new THREE.Vector2(...q)), 28);
  add(L([[0, 0], [.062, 0], [.066, .006], [.066, .035], [.058, .048], [.030, .056], [.026, .066], [.034, .070], [.034, .078], [.0, .078]]), met); add(L([[.036, .195], [.040, .200], [.040, .208], [.026, .222], [.024, .240], [.032, .246], [.030, .254], [0, .262]]), met);
  const glass = new THREE.MeshBasicMaterial({ color: 0x2a1204, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }); add(L([[.030, .078], [.046, .105], [.050, .130], [.044, .160], [.036, .196]]), glass, 0, false);
  for (const s of [-1, 1]) { const t = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(.060 * s, .03, 0), V3(.076 * s, .06, 0), V3(.074 * s, .15, 0), V3(.060 * s, .215, 0), V3(.030 * s, .235, 0)]), 20, .0055, 8), st); G.add(t); }
  const wire = new THREE.Mesh(new THREE.TorusGeometry(.078, .0025, 6, 30, 3.1416), st); wire.position.y = .20; G.add(wire); for (const y of [.115, .150]) { const t = add(new THREE.TorusGeometry(.054, .0018, 6, 28), st, y); t.rotation.x = Math.PI / 2; }
  const fl = new THREE.Mesh(new THREE.SphereGeometry(.0125, 14, 14), glow(0xffa040, 14)); fl.scale.set(.75, 2.1, .75); fl.position.y = .118; fl.userData.glow = true; G.add(fl); G.userData = { flame: fl }; return G;
}
