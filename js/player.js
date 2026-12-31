// The player: arms-only movement, climbing, swimming, snap turning, plus keyboard and mouse for a PC.
import * as THREE from 'three';
import { G, V, clamp, resolve, groundY, buttons, pressButton, clearLine, burst } from './core.js';
import { Monkey, furOf, wearOf } from './monkey.js';
import { WEAPONS } from './weapons.js';

const HR = .075, HEAD_R = .16, BODY_R = .2, BODY_Y = -.33, LONG = 1.2, /* LONG: 1.2 = arms reach 20% further than yours really do */ ARM = 1.05 * LONG, GRAV = 9.8, PUSH = 1.25, MAXV = 7.8, FAST = 1.95, /* FAST: 1.95 = nearly twice as quick as it first was */ FLY = 1.5, UP = V(0, 1, 0);
const _a = V(), _b = V(), _n = V(), _q = new THREE.Quaternion(), _h = V();
export const waters = []; // {has(x,z), y}

export class Player {
  constructor(scene, camera, renderer) {
    this.r = renderer; this.cam = camera; this.rig = new THREE.Group(); scene.add(this.rig); this.rig.add(camera); this.yaw = 0; this.sz = 1; /* 1 = normal, 6 = giant */
    this.headL = V(0, 0, 0); this.headQ = new THREE.Quaternion(); this.head = V(); this.vel = V(); this.hist = []; this.grounded = false; this.mode = 'free'; this.wet = false; this.hp = 100;
    this.hands = [0, 1].map(i => ({ i, local: V(i ? .25 : -.25, -.35, -.3), lq: new THREE.Quaternion(), prev: V(), lv: V(), speed: 0, pos: V(), q: new THREE.Quaternion(), target: V(), n: V(), touch: false, grip: false, trig: false, active: false, src: null, wv: V(), last: V() }));
    this.body = new Monkey(scene, furOf(G.save.color), wearOf(G.save.outfit), { first: true });
    this.pitch = 0; this.keys = {}; this.turned = false; this.resetT = 0; this.punchT = [0, 0]; this.lastPunch = 0; this.aim = null;
    const lg = new THREE.BufferGeometry().setFromPoints([V(), V(0, 0, -1)]); this.laser = new THREE.Line(lg, new THREE.LineBasicMaterial({ color: 0xfff27a })); this.laser.visible = false; scene.add(this.laser);
  }
  dress() { this.body.look(furOf(G.save.color), wearOf(G.save.outfit)); }
  get vr() { return this.r.xr.isPresenting; }
  get heading() { _a.set(0, 0, -1).applyQuaternion(this.headQ).applyAxisAngle(UP, this.yaw); return Math.atan2(-_a.x, -_a.z); }
  buzz(i, power = .5, ms = 40) { const h = this.hands[i]?.src?.gamepad?.hapticActuators?.[0]; try { h?.pulse?.(clamp(power, 0, 1), ms); } catch (e) { /* no rumble */ } }
  sync() { this.rig.rotation.y = this.yaw; this.rig.updateMatrix(); this.rig.matrixWorld.copy(this.rig.matrix); this.head.copy(this.headL).applyMatrix4(this.rig.matrixWorld); }
  // put the player's head at a spot, looking a given way
  place(p, yaw) {
    if (yaw !== undefined) { _a.set(0, 0, -1).applyQuaternion(this.headQ); this.yaw = this.vr ? yaw - Math.atan2(-_a.x, -_a.z) : yaw; }
    this.rig.position.set(0, 0, 0); this.sync(); this.rig.position.copy(p).sub(this.head); this.sync(); this.vel.set(0, 0, 0); this.hist.length = 0; this.letGo();
  }
  letGo() { this.ropeT = 0; this.mantle = null; for (const h of this.hands) { h.rope = null; h.touch = false; h.target.copy(h.local).applyMatrix4(this.rig.matrixWorld); h.pos.copy(h.target); h.last.copy(h.pos); } }
  turn(a) { const p = this.head.clone(); this.yaw += a; this.sync(); this.rig.position.add(p.sub(this.head)); this.sync(); this.letGo(); }

  readVR(frame, ref) {
    const vp = frame.getViewerPose(ref); if (vp) { const t = vp.transform; this.headL.copy(t.position); this.headQ.copy(t.orientation); this.cam.position.copy(this.headL); this.cam.quaternion.copy(this.headQ); }
    for (const h of this.hands) h.active = false; let back = false; this.growBtn = false;
    for (const s of frame.session.inputSources) {
      if (s.handedness !== 'left' && s.handedness !== 'right') continue; const h = this.hands[s.handedness === 'right' ? 1 : 0]; h.src = s;
      const g = s.gripSpace && frame.getPose(s.gripSpace, ref), a = s.targetRaySpace && frame.getPose(s.targetRaySpace, ref); if (!g && !a) continue;
      h.active = true; h.local.copy((g || a).transform.position); h.lq.copy((a || g).transform.orientation); h.local.add(_a.set(0, 0, -.07).applyQuaternion(h.lq)); this.stretch(h);
      const b = s.gamepad?.buttons || [], x = s.gamepad?.axes?.[2] || 0; h.trigWas = h.trig; h.trig = !!b[0]?.pressed; h.grip = !!b[1]?.pressed || (b[1]?.value > .6); if (b[5]?.pressed) back = true; if (b[4]?.pressed) this.growBtn = true;
      if (h.i === 1) { if (Math.abs(x) > .65 && !this.turned) { this.turned = true; this.turn(-Math.sign(x) * Math.PI / 6); } else if (Math.abs(x) < .3) this.turned = false; }
    }
    this.back = back;
  }
  // longer arms: push the hand further out from the shoulders
  stretch(h) { _a.copy(this.headL); _a.y -= .18; h.local.sub(_a).multiplyScalar(LONG).add(_a); }
  readPC(dt) {
    this.headL.set(0, 0, 0); this.headQ.setFromAxisAngle(_a.set(1, 0, 0), this.pitch); this.cam.position.copy(this.headL); this.cam.quaternion.copy(this.headQ); this.back = !!this.keys.KeyB;
    for (const h of this.hands) { const s = h.i ? 1 : -1, t = this.punchT[h.i]; if (t > 0) this.punchT[h.i] = Math.max(0, t - dt); const k = t > 0 ? Math.sin((1 - t / .28) * Math.PI) : 0; h.active = true; h.local.set(s * (.26 - k * .22), -.24 + k * .17, -.38 - k * .42).applyQuaternion(this.headQ); this.stretch(h); h.lq.copy(this.headQ); h.grip = false; }
  }
  punch() { this.lastPunch = this.tip ? 1 : this.lastPunch ^ 1; if (this.punchT[this.lastPunch] <= 0) { this.punchT[this.lastPunch] = .28; G.audio.play('swing'); } }

  // slide the body through the world, stopping at walls; returns what stopped it
  move(d) {
    const z = this.sz, L = d.length(), k = Math.min(30, Math.max(1, Math.ceil(L / (.1 * z)))), st = _b.copy(d).divideScalar(k).clone(); let hit = false, gr = false; const nn = V();
    for (let i = 0; i < k; i++) {
      this.rig.position.add(st); this.sync();
      for (let it = 0; it < 2; it++) for (const [y, r] of [[0, HEAD_R * z], [BODY_Y * z, BODY_R * z]]) {
        _h.copy(this.head); _h.y += y; _a.copy(_h);
        if (resolve(_h, r, _n)) { hit = true; if (_n.y > .55) gr = true; nn.add(_n); this.rig.position.add(_h.sub(_a)); this.sync(); const vn = this.vel.dot(_n); if (vn < 0) this.vel.addScaledVector(_n, -vn); }
      }
    }
    this.grounded = gr; return hit;
  }
  aimAt(h) { const o = h.target, d = _a.set(0, 0, -1).applyQuaternion(h.q); let best = null, bd = 6; for (const b of buttons) { if (!b.on || !b.zone.visible) continue; _b.subVectors(b.pos, o); const t = _b.dot(d); if (t < .25 || t > bd) continue; if (_b.addScaledVector(d, -t).length() < .13 + t * .03) { best = b; bd = t; } } return best && clearLine(o.clone(), best.pos) ? best : null; }

  update(dt) {
    this.sync(); this.flying = false; const R = this.rig;
    for (const h of this.hands) { _a.subVectors(h.local, h.prev).divideScalar(dt); if (h.fresh) _a.set(0, 0, 0); h.fresh = !h.active; h.lv.lerp(_a, .6); h.speed = h.lv.length(); h.wv.copy(h.lv).applyAxisAngle(UP, this.yaw).multiplyScalar(this.sz); h.prev.copy(h.local); h.q.setFromAxisAngle(UP, this.yaw).multiply(h.lq); }
    this.resetT = this.back ? this.resetT + dt : 0; if (this.resetT > 1.2 && G.home) { this.resetT = -99; G.home(); }
    if (this.mode === 'free') { this.vr ? this.freeVR(dt) : this.freePC(dt); this.swim(dt); if (this.head.y < -9) G.home?.(); }
    else { this.drive?.(dt); this.sync(); for (const h of this.hands) { h.touch = false; h.target.copy(h.local).applyMatrix4(R.matrixWorld); h.pos.copy(h.target); } }
    // buttons: poke them, or point and pull the trigger
    let aim = null;
    for (const h of this.hands) if (h.active && this.mode !== 'car') { // no pressing buttons while you drive
      if (!h.trig) h.used = false; h.aimB = null;
      for (const b of buttons) { const near = Math.abs(h.pos.x - b.pos.x) < .4 && b.zone.visible && b.on && Math.hypot(h.pos.x - b.pos.x, h.pos.z - b.pos.z) < .2 && Math.abs(h.pos.y - b.pos.y) < .13; if (near && !b.inside[h.i] && this.vr) { this.buzz(h.i, .8, 60); pressButton(b); } b.inside[h.i] = near; }
      if (this.vr) { const b = h.aimB = this.aimAt(h); if (b) { aim = [h.target, b]; if (h.trig && !h.trigWas) { h.used = true; this.buzz(h.i, .8, 60); pressButton(b); } } }
    }
    this.laser.visible = !!aim; if (aim) { const a = this.laser.geometry.attributes.position; a.setXYZ(0, ...aim[0].toArray()); a.setXYZ(1, ...aim[1].pos.toArray()); a.needsUpdate = true; this.laser.geometry.computeBoundingSphere(); }
    const yaw = this.heading, hs = this.hands; this.body.s = this.sz; this.body.pose(this.head, _q.setFromAxisAngle(UP, this.yaw).multiply(this.headQ), hs.map(h => h.pos), hs.map(h => h.q), yaw);
    this.body.arm.forEach((a, i) => { a.up.visible = a.fo.visible = a.ha.visible = hs[i].active; });
  }
  click() { // PC only
    if (this.sz > 1.5) return this.bigClick();
    const h = { target: this.head, q: _q.setFromAxisAngle(UP, this.yaw).multiply(this.headQ).clone() }; const b = this.aimAt(h); if (b) pressButton(b); else if (WEAPONS[G.weapon()]?.gun && !(this.tip && G.fight.close)) G.shoot(); else this.punch();
  }

  get canFly() { return !!wearOf(G.save.outfit)?.robot && !G.fight?.on && this.sz === 1 && !(G.heist?.on && G.heist.bag > 0); } // sacks of money are too heavy to fly with
  // ropes: squeeze GRIP near one to latch on, then pull down to climb. Letting go gives you a moment to grab again
  climbRope(dt) {
    let on = null, dy = 0, n = 0; const M4 = this.rig.matrixWorld;
    for (const h of this.hands) {
      if (!h.active || !h.grip) { h.noRope = false; if (h.rope) { h.rope = null; this.ropeT = .35; } continue; } h.target.copy(h.local).applyMatrix4(M4);
      if (!h.rope && !h.noRope) { const q = G.ropes.find(q => q.on && h.target.y < q.y1 + .15 && Math.hypot(h.target.x - q.x, h.target.z - q.z) < .4); if (q) { h.rope = q; h.ropeY = h.local.y; this.buzz(h.i, .6, 60); G.audio.play('pat', 1); } }
      if (h.rope) { on = h.rope; dy += h.ropeY - h.local.y; h.ropeY = h.local.y; n++; }
    }
    if (on?.over && this.head.y > on.y1 - .6) this.mantle = on; // near the top it swings you over on to the pillar, even if you let go
    if (this.mantle) {
      const q = this.mantle, f = 1 - Math.exp(-9 * dt), d = V((q.over.x - this.head.x) * f, (q.y1 - .35 - this.head.y) * f, (q.over.z - this.head.z) * f); this.vel.set(0, 0, 0); this.move(d); this.mantleT = (this.mantleT || 0) + dt;
      if (!q.on || this.mantleT > 1.5 || Math.hypot(q.over.x - this.head.x, q.over.z - this.head.z) < .12) { this.letGo(); this.mantleT = 0; for (const h of this.hands) h.noRope = h.grip; } for (const h of this.hands) { h.touch = h.held = false; h.target.copy(h.local).applyMatrix4(M4); h.pos.copy(h.target); } return true;
    }
    if (!on) { if (!(this.ropeT > 0)) return false; this.ropeT -= dt; } this.vel.set(0, 0, 0); this.hist.length = 0; this.held = false;
    if (on) {
      const d = V(0, clamp(dy / n * on.k, -.4, .4), 0); if (this.head.y + d.y > on.y1 + .05) d.y = Math.max(0, on.y1 + .05 - this.head.y);
      const x = this.head.x - on.x, z = this.head.z - on.z, L = Math.hypot(x, z) || 1, f = 1 - Math.exp(-7 * dt), tx = on.x + x / L * .42, tz = on.z + z / L * .42; d.x = (tx - this.head.x) * f; d.z = (tz - this.head.z) * f; this.move(d);
    }
    for (const h of this.hands) { h.touch = h.held = false; h.target.copy(h.local).applyMatrix4(M4); h.pos.copy(h.target); if (h.rope) { h.pos.x = h.rope.x; h.pos.z = h.rope.z; } } return true;
  }
  freeVR(dt) {
    if (this.climbRope(dt)) return;
    const R = this.rig, robot = this.canFly, jets = robot ? this.hands.filter(h => h.active && h.trig && !h.used && !h.aimB) : [];
    if (jets.length) { // robot suit: fly the way your hand points, two triggers go faster
      this.flying = true; const d = V(); for (const h of jets) d.add(_a.set(0, 0, -1).applyQuaternion(h.q)); if (d.lengthSq() < .01) d.set(0, 1, 0); d.normalize().multiplyScalar((jets.length > 1 ? 13 : 8.5) * FLY); this.vel.lerp(d, 1 - Math.exp(-3 * dt));
      this.move(_a.copy(this.vel).multiplyScalar(dt).clone()); this.held = false; this.hist.length = 0; for (const h of this.hands) { h.touch = h.held = false; h.target.copy(h.local).applyMatrix4(R.matrixWorld); h.pos.copy(h.target); } return;
    }
    const z = this.sz, HZ = HR * z, big = z > 1.5 ? 2.2 : 1; let any = this.hands.some(h => h.touch);
    if (!any) { this.vel.y -= GRAV * (G.grav ?? 1) * big * dt; if (robot && this.vel.y < -3.2) this.vel.y = -3.2; if (this.grounded) { const f = Math.exp(-7 * dt); this.vel.x *= f; this.vel.z *= f; } const l = this.vel.length(); if (l > 24 * big) this.vel.multiplyScalar(24 * big / l); this.move(_a.copy(this.vel).multiplyScalar(dt).clone()); }
    const sum = V(); let cnt = 0;
    for (const h of this.hands) {
      if (!h.active) { h.touch = false; continue; }
      h.target.copy(h.local).applyMatrix4(R.matrixWorld); _a.subVectors(h.target, this.head); const L = _a.length(); if (L > ARM * z) h.target.copy(this.head).addScaledVector(_a, ARM * z / L); if (h.carry) { h.touch = h.held = false; h.pos.copy(h.target); continue; }
      if (h.touch) {
        _a.subVectors(h.pos, h.target); const away = _a.dot(h.n);
        if ((!h.grip && away < -.015 * z) || (h.held && !h.grip && away < .005 * z) || _a.length() > .95 * LONG * z || !resolve(_b.copy(h.pos), HZ + .04 * z, _n)) { h.touch = false; h.held = false; }
        if (h.touch && h.grip) h.held = true;
      }
      if (!h.touch) {
        // sweep the hand from where it was to where it wants to be
        const from = h.pos, d = _b.subVectors(h.target, from).clone(), D = d.length(), k = Math.min(40, Math.max(1, Math.ceil(D / (HZ * .6)))); d.divideScalar(k); const p = from.clone(); let hit = false;
        for (let i = 0; i < k && !hit; i++) { p.add(d); if (resolve(p, HZ, _n)) { hit = true; h.n.copy(_n); } }
        if (!hit && h.grip) { _a.copy(p); if (resolve(_a, HZ + .07 * z, _n)) { hit = true; h.n.copy(_n); } }
        h.pos.copy(p);
        if (hit) { h.touch = true; h.held = h.grip; const v = clamp(h.wv.length() * .25 + this.vel.length() * .12, .15, 1); this.buzz(h.i, v * .7, 30); G.audio.play('pat', v); }
      }
      if (h.touch) { sum.add(_a.subVectors(h.pos, h.target)); cnt++; }
    }
    any = cnt > 0;
    if (any) {
      sum.divideScalar(cnt); if (sum.length() > .6 * z) sum.setLength(.6 * z); const was = R.position.clone(); this.vel.set(0, 0, 0);
      if (!this.hands.some(h => h.held)) { const ex = V(sum.x, 0, sum.z).multiplyScalar(FAST / LONG - 1); sum.add(ex); for (const h of this.hands) if (h.touch) { h.pos.add(ex); if (resolve(h.pos, HZ, _n)) h.n.copy(_n); } } this.move(sum);
      const v = R.position.clone().sub(was).divideScalar(dt); this.hist.push(v); if (this.hist.length > 5) this.hist.shift(); this.held = true;
      // when both hands are planted let them drift so they never fight each other
      for (const h of this.hands) if (h.touch) { h.target.copy(h.local).applyMatrix4(R.matrixWorld); if (cnt > 1 && !h.held) { _a.subVectors(h.target, h.pos); _a.addScaledVector(h.n, -_a.dot(h.n)).multiplyScalar(.5); h.pos.add(_a); if (resolve(h.pos, HZ, _n)) h.n.copy(_n); } }
    } else if (this.held) { // let go: fly off at the speed you pushed
      this.held = false; const v = V(); for (const q of this.hist) v.add(q); v.divideScalar(this.hist.length || 1).multiplyScalar(PUSH); const l = v.length(), fl = Math.hypot(v.x, v.z), cap = MAXV * FAST * big; if (fl > cap) { v.x *= cap / fl; v.z *= cap / fl; } v.y = Math.min(v.y, MAXV * big); if (l > .5) this.vel.copy(v); this.hist.length = 0;
    }
    for (const h of this.hands) { h.target.copy(h.local).applyMatrix4(R.matrixWorld); if (!h.touch && h.active) { /* carry a free hand along with the body, but never through a wall */ _a.copy(h.target); if (h.target.distanceTo(h.pos) > .9 * LONG * z || !resolve(_a, HZ, _n)) h.pos.copy(h.target); } }
  }
  freePC(dt) {
    const k = this.keys, f = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0), s = (k.KeyD ? 1 : 0) - (k.KeyA ? 1 : 0); if (k.ArrowLeft) this.yaw += 2 * dt; if (k.ArrowRight) this.yaw -= 2 * dt;
    const fly = this.canFly && k.Space, big = this.sz > 1.5 ? 2 : 1, sp = (fly ? 9 : 5) * FAST * big, w = _a.set(s, 0, -f); if (w.lengthSq()) w.normalize(); w.applyAxisAngle(UP, this.yaw).multiplyScalar(sp); const c = 1 - Math.exp(-(this.grounded || this.wet ? 12 : 4) * dt); this.vel.x += (w.x - this.vel.x) * c; this.vel.z += (w.z - this.vel.z) * c;
    this.vel.y -= GRAV * (G.grav ?? 1) * big * dt; if (fly) { this.flying = true; this.vel.y += (6 - this.vel.y) * (1 - Math.exp(-4 * dt)); } else if (k.Space && (this.grounded || this.wet)) { this.vel.y = (this.wet ? 3.5 : 6) * big; } 
    const before = this.head.clone(); this.move(_b.copy(this.vel).multiplyScalar(dt).clone());
    // walking into a wall climbs it, so a PC player can reach everything too
    if (f > 0 && this.head.distanceTo(before) < sp * dt * .45) this.vel.y = 3 * big;
    for (const h of this.hands) { h.target.copy(h.local).applyMatrix4(this.rig.matrixWorld); h.pos.copy(h.target); }
  }
  swim(dt) {
    let wy = -99; const x = this.head.x, z = this.head.z; for (const w of waters) if (w.has(x, z) && this.head.y < w.y + 1.2) wy = Math.max(wy, w.y);
    const deep = wy - (this.head.y + BODY_Y), was = this.wet; this.wet = deep > .05;
    if (this.wet && !was && this.vel.y < -1.2) { G.audio.play('splash', clamp(-this.vel.y / 5, .3, 1)); burst(V(x, wy + .1, z), 40, [0xffffff, 0x9fe4ff, 0x4fc3f7], clamp(-this.vel.y * .6, 1.5, 4), .8); }
    if (this.wet) {
      this.vel.y += GRAV * 1.35 * clamp(deep / .32, 0, 1.5) * dt; const f = Math.exp(-1.7 * dt); this.vel.multiplyScalar(f);
      if (this.vr) for (const h of this.hands) if (h.active && !h.touch && h.pos.y < wy + .03 && h.wv.length() > .35) { this.vel.addScaledVector(h.wv, -2.6 * FAST / LONG * dt); if (Math.random() < dt * 5) { G.audio.play('swim'); this.buzz(h.i, .15, 20); } }
    }
    if (G.world !== 'island' && G.world !== 'city') return; if (this.head.y > 48) { this.vel.y = Math.min(this.vel.y, 0); } if (G.world === 'city') return;
    const r = Math.hypot(x, z); if (r > 108) { this.rig.position.x -= x * (1 - 108 / r); this.rig.position.z -= z * (1 - 108 / r); this.sync(); } if (r > 92) { this.vel.x -= x / r * 14 * dt; this.vel.z -= z / r * 14 * dt; }
  }
}
