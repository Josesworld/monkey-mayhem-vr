// The waterpark: climb the tower, ride three slides, splash in the pool.
import * as THREE from 'three';
import { G, V, H0, M, Builder, zone, sign, put, button, toLocal, toWorld, burst, clamp, lerp } from './core.js';
import { waters } from './player.js';
import { buildRope } from './space.js';

export function buildWaterpark() {
  const Z = zone('water', 216, 41), B = new Builder(Z), RR = 18, TZ = -10, PX = 0, PZ = 5, PR = 6.6;
  // fence with a gate facing the island centre
  const seg = 40; for (let i = 0; i < seg; i++) { const a = (i + .5) / seg * 6.2832, d = Math.abs(((a + Math.PI) % 6.2832) - Math.PI); if (d < .17) continue; B.add(new THREE.BoxGeometry(2 * RR * Math.tan(Math.PI / seg) + .05, 2, .2), i % 2 ? 0x18b4cc : 0xffffff, { p: [Math.sin(a) * RR, 1, Math.cos(a) * RR], r: [0, a, 0], c: true }); }
  for (const s of [-1, 1]) B.box(.7, 5, .7, 0xffc933, s * 3.1, 2.5, RR); put(Z, sign(6.4, 1.5, ['SPLASH ISLAND', { t: 'WATERPARK', s: .8, c: '#ffe14a' }], { px: 512, bg: '#0c93a8', color: '#fff', double: true }), 0, 5, RR);
  // pool
  B.add(new THREE.CylinderGeometry(PR + .5, PR + .8, .7, 40, 1, true), 0xf4f4f8, { p: [PX, .35, PZ], c: true, j: .02 }); B.add(new THREE.CylinderGeometry(PR, PR, .7, 40, 1, true), 0x49c6e8, { p: [PX, .35, PZ], mat: 'lit2', c: true, j: .02 }); B.add(new THREE.RingGeometry(PR, PR + .5, 40), 0xffc933, { p: [PX, .7, PZ], r: [-Math.PI / 2, 0, 0], c: true, j: .02 }); B.add(new THREE.CircleGeometry(PR, 40), 0x49c6e8, { p: [PX, .07, PZ], r: [-Math.PI / 2, 0, 0], j: .04 });
  const wt = G.waterTex.clone(); wt.repeat.set(3, 3); const pool = new THREE.Mesh(new THREE.CircleGeometry(PR, 40), new THREE.MeshLambertMaterial({ map: wt, transparent: true, opacity: .62, emissive: 0x0a5a78 })); pool.rotation.x = -Math.PI / 2; pool.position.set(PX, .56, PZ); Z.add(pool); const pc = toWorld(Z, PX, 0, PZ); waters.push({ y: H0 + .56, has: (x, z) => Math.hypot(x - pc.x, z - pc.z) < PR });
  const ring = (x, z, c) => { B.add(new THREE.TorusGeometry(.42, .15, 8, 18), c, { p: [x, .62, z], r: [Math.PI / 2, 0, 0] }); }; ring(-3, 7, 0xff5c8a); ring(2.4, 9.4, 0xffd23f); ring(4.6, 6.4, 0x7dff8a);
  // tower
  const P1 = 4, P2 = 8.4; for (const x of [-3, 3]) for (const z of [TZ - 3, TZ + 3]) B.cyl(.22, .26, P2 + 3, 0xffc933, x, (P2 + 3) / 2, z); B.box(6.6, .3, 6.6, 0xff8a1e, 0, P1 - .15, TZ); B.box(6.6, .3, 6.6, 0xff5c8a, 0, P2 - .15, TZ);
  for (let i = 0; i < 8; i++) B.add(new THREE.CylinderGeometry(.02, 5.2, 1.8, 3, 1, false, i / 8 * 6.2832, 6.2832 / 8), i % 2 ? 0xffffff : 0x18b4cc, { p: [0, P2 + 3.9, TZ], j: 0, c: true });
  B.box(9.8, .25, 2, 0xb27c4a, -7.4, P1 / 2 - .12, TZ - 2, { r: [0, 0, Math.atan2(P1, 9)] }); // ramp to the first floor
  for (let i = 0; i < 5; i++) B.box(1.5, .25, 1.5, [0x7dff8a, 0xffd23f, 0x35c9ff, 0xb57bff, 0xff8a1e][i], 2.5 - i * 1.2, P1 + .75 + i * .8, TZ - 4); B.box(5.4, .3, 1.6, 0xff8a1e, 0, P1 - .15, TZ - 4); // ledges up the back
  for (const s of [-1, 1]) { B.box(1.7, P2, .3, 0x8d8f94, s * 2.2, P2 / 2, TZ + 3.35); for (let i = 0; i < 20; i++) B.sph(.11, [0xff5c8a, 0xffd23f, 0x35c9ff, 0x7dff8a][i % 4], s * 2.2 + ((i * 7) % 5 - 2) * .3, .5 + i * .4, TZ + 3.54, { d: 0, c: true }); } // climbing walls
  for (const [x, z, w, d, y] of [[-3.2, TZ + 1.9, .1, 2.4, P2], [-3.2, TZ - 1.7, .1, 2.8, P2], [3.2, TZ - 1.2, .1, 3.6, P2], [3.2, TZ, .1, 6.2, P1], [2.2, TZ + 3.2, 1.7, .1, P1], [-2.2, TZ + 3.2, 1.7, .1, P1]]) B.box(w, .6, d, 0xffffff, x, y + .3, z);
  put(Z, sign(2.4, .8, ['CLIMB UP!', { t: 'Hold GRIP on the wall', s: .8 }], { px: 384, bg: '#0c93a8', color: '#fff' }), 0, 2.4, TZ + 3.3); 
  // slides
  const slides = [
    { n: 'RED DROP', c: 0xe5322d, pts: [[0, P2 + .45, TZ + 2.2], [0, P2 + .35, TZ + 3.4], [0, P2 - 1.4, TZ + 4.9], [0, 3.6, TZ + 8.2], [0, 1.5, TZ + 10.8], [0, 1.1, TZ + 13.2]] },
    { n: 'BLUE TWISTER', c: 0x2262e0, pts: [[2.4, P2 + .45, -8.4], [3.6, P2 + .3, -7.9]] }, { n: 'GREEN WIGGLE', c: 0x2fa336, pts: [[-2.4, P1 + .45, -8.6], [-3.8, P1 + .3, -8.3], [-6.6, 3.7, -6.4], [-8.4, 2.9, -3.2], [-9.8, 2.3, .2], [-8.8, 1.7, 3.2], [-6, 1.15, 4.6]] }];
  for (let i = 1; i <= 26; i++) { const t = i / 26, a = Math.PI - t * 6.2832 * 2.02; slides[1].pts.push([8.3 + Math.cos(a) * 4.1, lerp(P2 + .1, 1.9, t), -7 + Math.sin(a) * 4.1]); } slides[1].pts.push([4.1, 1.4, -3.4], [3.8, 1.1, -.6]);
  for (const s of slides) {
    const c = s.curve = new THREE.CatmullRomCurve3(s.pts.map(p => V(...p)), false, 'centripetal'); s.len = c.getLength(); const n = Math.ceil(s.len / .55), r = .72, pos = [], col = [], K = 9, idx = [], C = new THREE.Color(s.c), W2 = new THREE.Color(0xdff6ff), t = V(), side = V(); s.tab = [];
    for (let i = 0; i <= n; i++) { const p = c.getPointAt(i / n); c.getTangentAt(i / n, t); side.set(-t.z, 0, t.x).normalize(); const up = side.clone().cross(t).normalize(); for (let k = 0; k <= K; k++) { const a = Math.PI * (k / K) * 1.1 - .157, x = Math.cos(a) * r, y = -Math.sin(a) * r; pos.push(p.x + side.x * x + up.x * y, p.y + .28 + side.y * x + up.y * y, p.z + side.z * x + up.z * y); const cc = k > 3 && k < 6 ? W2 : C; col.push(cc.r, cc.g, cc.b); } if (i < n) for (let k = 0; k < K; k++) { const q = i * (K + 1) + k; idx.push(q, q + 1, q + K + 1, q + 1, q + K + 2, q + K + 1); } if (i % 7 === 5 && p.y > 1.8) B.cyl(.1, .12, p.y - .4, 0xf4f4f8, p.x, (p.y - .4) / 2, p.z, { seg: 7 }); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); B.collide(g); const k = g.toNonIndexed(); B.raw(k, 'lit2');
    const p0 = c.getPointAt(0); s.go = p0.clone(); put(Z, sign(1.5, .4, [s.n], { px: 320, bg: '#' + C.getHexString(), color: '#fff', double: true }), p0.x + (s === slides[2] ? -.9 : s === slides[1] ? .9 : 0), p0.y + 1.35, p0.z + (s === slides[0] ? 1 : 0), s === slides[0] ? 0 : Math.PI / 2);
  }
  // tipping bucket
  const bk = new THREE.Group(); bk.position.set(-3.6, 5.6, 8); Z.add(bk); const b = new Builder(bk); b.add(new THREE.CylinderGeometry(.9, .65, 1.3, 14, 1, true), 0xff5c8a, { mat: 'lit2' }); b.cyl(.66, .66, .05, 0xff5c8a, 0, -.62, 0, { c: false }); b.add(new THREE.CircleGeometry(.85, 14), 0x8fe3ff, { p: [0, .45, 0], r: [-Math.PI / 2, 0, 0] }); b.build(); for (const s of [-1, 1]) B.cyl(.09, .11, 6, 0xffc933, -3.6 + s * 1.1, 3, 8); B.beam(V(-4.7, 5.8, 8), V(-2.5, 5.8, 8), .07, 0xffc933);
  // ticket desk
  B.box(2.2, 2.6, 1.4, 0xff8a1e, 5.6, 1.3, RR + 1.4); B.add(new THREE.ConeGeometry(1.9, .9, 4), 0xffffff, { p: [5.6, 3, RR + 1.4], r: [0, Math.PI / 4, 0] }); put(Z, sign(1.9, 1, ['TICKETS', { t: '£5 to enter', c: '#7dff8a' }], { px: 384, bg: '#0c5a68' }), 5.6, 1.7, RR + 2.12); 
  const gate = new THREE.Group(); Z.add(gate); const gb = new Builder(gate); for (let i = 0; i < 5; i++) gb.box(5.6, .12, .12, i % 2 ? 0xffffff : 0xe5322d, 0, .4 + i * .4, RR, { c: false }); gb.build(); let ticket = false, nag = 0;
  button(Z, B, 3.9, RR + 2.6, 0x18b4cc, () => { if (ticket) return G.toast('You already have a ticket'); if (G.pay(5, 'the waterpark')) { ticket = true; G.toast('Welcome to Splash Island!\nRide the slides, or climb the ROPE TO SPACE', 4); } }); buildRope(Z, B); B.build();

  let sl = null, tip = 12; const PL = V();
  G.updaters.push((dt, T) => {
    if (!Z.visible) return; const P = G.player, l = toLocal(Z, P.head, PL), d = Math.hypot(l.x, l.z); wt.offset.set(T * .02, T * .013); pool.position.y = .56 + Math.sin(T * 1.4) * .012; gate.position.y = lerp(gate.position.y, ticket ? 2.9 : 0, 1 - Math.exp(-4 * dt)); nag -= dt;
    if (P.mode === 'free' && !ticket && d < RR + .3 && l.y > 11) { if (l.y < 14.5) { P.rig.position.y += 14.5 - l.y; P.vel.y = Math.max(0, P.vel.y); P.sync(); } } else if (P.mode === 'free' && !ticket && d < RR + .3) { const k = (RR + .3) / Math.max(d, .1), w = toWorld(Z, l.x * k, l.y, l.z * k); P.rig.position.x += w.x - P.head.x; P.rig.position.z += w.z - P.head.z; P.sync(); P.letGo(); P.vel.x *= .2; P.vel.z *= .2; if (nag <= 0) { nag = 5; G.toast('Waterpark: £5 to enter\nPress the button by the ticket desk', 3); G.audio.play('nope'); } }
    if (ticket && d > RR + 7) ticket = false;
    tip -= dt; bk.rotation.x = tip < 0 ? Math.sin(clamp(-tip / 1.6, 0, 1) * Math.PI) * 2.1 : 0; if (tip < 0 && tip > -1 && Math.random() < dt * 40) burst(toWorld(Z, -3.6 + (Math.random() - .5), 5.2, 8.7), 8, [0xffffff, 0x9fe4ff, 0x4fc3f7], 1.2, 1); if (tip < 0 && !bk.s) { bk.s = 1; if (d < 25) G.audio.play('splash', .7); } if (tip < -1.6) { tip = 14; bk.s = 0; }
    // hop on at the top of a slide
    if (P.mode === 'free' && ticket) for (const s of slides) if (Math.hypot(l.x - s.go.x, l.z - s.go.z) < .75 && l.y - .33 > s.go.y - .75 && l.y - .33 < s.go.y + .55) {
      sl = s; P.mode = 'slide'; let u = 0, v = 1.8, sway = 0, sv = 0; G.audio.play('whoosh'); const t = V(), t2 = V(), h0 = P.head.clone(), blend = { k: 0 };
      P.drive = dt => {
        s.curve.getTangentAt(clamp(u / s.len, 0, 1), t); v = clamp(v + (-t.y * 9.8 * .62 - v * .16 + 1.1) * dt, 1.5, 9.5); u += v * dt; const e = clamp(u / s.len, 0, 1), p = s.curve.getPointAt(e); s.curve.getTangentAt(Math.min(1, e + .02), t2); const bend = (t.x * t2.z - t.z * t2.x); sv += (-sway * 30 - sv * 5 - bend * v * 9) * dt; sway = clamp(sway + sv * dt, -.34, .34);
        const sx = -t.z, sz = t.x, n = Math.hypot(sx, sz) || 1, target = toWorld(Z, p.x + sx / n * sway, p.y + .32 + sway * sway * .8, p.z + sz / n * sway); blend.k = Math.min(1, blend.k + dt * 3.5); target.lerpVectors(h0, target, blend.k); P.rig.position.add(target.sub(P.head)); P.sync();
        if (Math.random() < dt * 14) { burst(P.head.clone().add(V(0, -.4, 0)), 3, [0xffffff, 0x9fe4ff], 1.3, .4); P.buzz(Math.random() < .5 ? 0 : 1, .15, 25); } if (Math.random() < dt * 5) G.audio.play('swim', 1.4);
        if (u >= s.len) { const w = t.clone().transformDirection(Z.matrixWorld); P.mode = 'free'; P.drive = null; P.letGo(); P.vel.copy(w).multiplyScalar(Math.min(v, 6)); P.vel.y = -1.5; P.hist.length = 0; G.toast(`WHEEEE! ${s.n}`, 2); }
      }; break;
    }
  });
  G.updaters.push(() => { if (G.player.mode !== 'slide') sl = null; });
}
