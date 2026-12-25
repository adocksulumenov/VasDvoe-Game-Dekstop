import * as THREE from 'three';
import { walker } from './body.js';
import { A } from './audio.js';
export class Ilya {
  constructor(scene) {
    this.o = walker(0x3a4030); this.o.visible = false; scene.add(this.o); this.pos = new THREE.Vector3(13.4, 0, 0); this.yaw = -Math.PI / 2; this.aim = 0; this.mode = 'off'; this.ph = 0; this.exp = 0; this.I = 0; this.say = 6; this.t = 0; this.i = 0; this.wait = 0;
    const l = this.l = new THREE.SpotLight(0xffe6bd, 0, 18, .40, .6, 1.5); l.castShadow = true; l.shadow.mapSize.set(1024, 1024); l.shadow.camera.near = .22; l.shadow.camera.far = 18; l.shadow.bias = -.0012; l.shadow.normalBias = .02; l.shadow.radius = 2; scene.add(l, l.target); this.dir = new THREE.Vector3(1, 0, 0); this.lp = new THREE.Vector3();
    this.path = [[11.2, 0, .6], [8.6, 0, 2.6], [5.2, 0, .6], [3.1, 0, 2.6], [1.7, 0, 1.4], [6.8, 0, .8], [10.6, 0, 2.2], [13.2, 0, 1.6]]; this.lit = 0;
  }
  start() { this.pos.set(13.5, 0, 0); this.yaw = -Math.PI / 2; this.mode = 'patrol'; this.i = 0; this.exp = 0; this.grace = 8; this.wait = 2.5; this.o.visible = true; this.lit = 1; }
  hide() { this.mode = 'off'; this.o.visible = false; this.lit = 0; this.exp = 0; }
  // стоячая постановка
  pose(x, y, z, yaw, lit = 0) { this.mode = 'pose'; this.pos.set(x, y, z); this.yaw = yaw; this.o.visible = true; this.lit = lit; }
  update(dt, t, G) {
    const u = this.o.userData; let v = 0; const P = G.player.pos;
    if (this.mode === 'patrol' && !G.frozen) {
      const dx = P.x - this.pos.x, dz = P.z - this.pos.z, D = Math.hypot(dx, dz); const f = [Math.sin(this.yaw + this.aim), Math.cos(this.yaw + this.aim)]; const c = (dx * f[0] + dz * f[1]) / (D || 1); const los = G.los(this.pos.x, this.pos.z, P.x, P.z); const lan = G.player.K > .2; let r = 0;
      if (los && c > .90 && D < (lan ? 12 : 7.5)) r = (lan ? 1.15 : .55) * (1.25 - D / 14); if (los && D < 1.5) r = Math.max(r, 1.5); if (los && lan && c > .3 && D < 5) r = Math.max(r, .35);
      this.exp = Math.max(0, Math.min(1.05, this.exp + (r > 0 ? r * .50 : -.28) * dt)); if (this.grace > 0) { this.grace -= dt; this.exp = Math.min(this.exp, .42); } const alert = this.exp > .22 && los;
      const hear = G.player.run && D < 7 && los; let want;
      if (alert || hear) { want = Math.atan2(dx, dz); this.wait = 1.2; if (!this.al) { this.al = true; A.voice(['i2', 'i5'][Math.random() * 2 | 0], { p: { x: this.pos.x, y: 1.6, z: this.pos.z } }); G.ui.sub(this.exp > .5 ? '…' : 'Кто здесь?', 'ФИГУРА', 2); } if (this.exp > .5 && D > 1.6) { v = .55; } }
      else { if (this.exp < .05) this.al = false; const w = this.path[this.i]; const ax = w[0] - this.pos.x, az = w[1] - this.pos.z, d = Math.hypot(ax, az); if (d < .15) { if (!this._w) { this._w = true; this.wait = w[2]; } this.wait -= dt; const near = [[8.6, -1], [3.4, -1], [2.6, 1], [10.6, 1]].find(q => Math.abs(q[0] - this.pos.x) < .7); want = near && w[2] > 2 ? (near[1] < 0 ? Math.PI : 0) + Math.sin(t * .8) * .35 : this.yaw; if (this.wait < 0) { this.i = (this.i + 1) % this.path.length; this._w = false; } } else { want = Math.atan2(ax, az); let q = want - this.yaw; q = Math.atan2(Math.sin(q), Math.cos(q)); if (Math.abs(q) < .5) v = .92; } }
      let q = want - this.yaw; q = Math.atan2(Math.sin(q), Math.cos(q)); this.yaw += Math.max(-2.1 * dt, Math.min(2.1 * dt, q * dt * 4)); this.aim = Math.sin(t * .7) * .16 * (alert ? .2 : 1);
      this.pos.x += Math.sin(this.yaw) * v * dt; this.pos.z += Math.cos(this.yaw) * v * dt; this.pos.z = Math.max(-.3, Math.min(.3, this.pos.z));
      this.say -= dt; if (this.say < 0) { this.say = 11 + Math.random() * 9; const k = ['i3', 'i4', 'i5'][Math.random() * 3 | 0]; A.voice(k, { p: { x: this.pos.x, y: 1.6, z: this.pos.z }, lp: 2600 }); if (D < 9) G.ui.sub({ i3: 'Уходи… Прошу тебя. Уходи.', i4: 'Я слышу, как ты ходишь.', i5: 'Я знаю, что ты здесь.' }[k], 'ФИГУРА', 4); }
      if (this.exp >= 1) { this.mode = 'caught'; G.caught(); }
    } else this.exp = Math.max(0, this.exp - dt * .5);
    const po = Math.floor(this.ph / Math.PI); this.ph += v * dt * 4.6; if (Math.floor(this.ph / Math.PI) !== po) A.step('wood', { x: this.pos.x, y: 0, z: this.pos.z }, 1.5); this.v = (this.v || 0) + (v - (this.v || 0)) * Math.min(1, dt * 6); const k = Math.min(1, this.v / .9), s = Math.sin(this.ph);
    this.o.position.set(this.pos.x, this.pos.y + Math.abs(Math.cos(this.ph)) * .025 * k, this.pos.z); this.o.rotation.y = this.yaw; u.L.rotation.x = s * .48 * k; u.R.rotation.x = -s * .48 * k; u.AL.rotation.x = -s * .35 * k; u.hips.rotation.set(.05 + .03 * k, s * .05 * k, Math.cos(this.ph) * .025 * k + Math.sin(t * .8) * .008); u.AR.rotation.set(-.10 + Math.sin(t * 1.1) * .02, this.aim * .8, .05); u.hood.rotation.set(Math.sin(t * .6) * .05, this.aim * .9, Math.sin(t * .43) * .05); u.lamp.visible = this.mode !== 'pose' || this.lit > 0;
    this.k = (this.k || 0) + (this.lit - (this.k || 0)) * Math.min(1, dt * 9); const K = this.o.visible ? this.k * (.95 + .05 * Math.sin(t * 40) * Math.sin(t * 3)) : 0;
    if (!this.floor) { this.o.updateMatrixWorld(true); u.lamp.userData.lens.getWorldPosition(this.lp); const a = this.yaw + this.aim; this.dir.set(Math.sin(a), -.06, Math.cos(a)).normalize(); }
    this.l.position.copy(this.lp).addScaledVector(this.dir, -.02); this.l.target.position.copy(this.lp).add(this.dir); const KK = this.floor ? this.floor : K; this.l.intensity = 46 * KK; this.K = KK; this.l.shadow.autoUpdate = KK > .01;
    const e = G.camP.clone().sub(this.lp).normalize().dot(this.dir); const fl = K * (1.5 + 70 * Math.pow(Math.max(0, e), 14)); u.lamp.userData.lens.material.color.setRGB(fl, fl * .88, fl * .68);
  }
}
