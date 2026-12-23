// The funfair: a big ferris wheel, a carousel and a test-your-strength bell.
import * as THREE from 'three';
import { G, V, M, Builder, zone, sign, put, button, toWorld, burst, clamp } from './core.js';
import { frozen, wearOf } from './monkey.js';

// Sit the player on something that moves. at(t) gives the seat's position.
export function ride(at, secs, out, yaw, done) {
  const P = G.player; G.fadeTo(() => {
    P.place(at(0), yaw); const base = P.headL.clone(); let t = 0; P.mode = 'ride';
    const off = () => { if (P.mode !== 'ride') return; P.mode = 'busy'; G.offRide = null; G.fadeTo(() => { P.mode = 'free'; P.drive = null; P.place(out, yaw); done?.(); }); }; G.offRide = off;
    P.drive = dt => { if (P.mode !== 'ride') return; t += dt; const p = at(t), b = base.clone().applyAxisAngle(V(0, 1, 0), P.yaw); P.rig.position.copy(p).sub(b); if (t > secs) off(); };
  });
}
export function buildFunfair() {
  const Z = zone('funfair', 288, 40), B = new Builder(Z), CY = 13.2, R = 11, CZ = -7, N = 10; const bright = [0xff4d6d, 0xffd23f, 0x35c9ff, 0x7dff8a, 0xff8a1e, 0xb57bff];
  // wheel supports
  for (const z of [CZ - 1.5, CZ + 1.5]) for (const s of [-1, 1]) B.beam(V(s * 6, 0, z), V(0, CY, z), .24, 0xf4f4f8, { c: true, seg: 8 }); B.beam(V(0, CY, CZ - 1.8), V(0, CY, CZ + 1.8), .5, 0xd1408a, { seg: 12 });
  const wheel = new THREE.Group(); wheel.position.set(0, CY, CZ); Z.add(wheel); const w = new Builder(wheel);
  for (const z of [-1, 1]) { w.add(new THREE.TorusGeometry(R, .13, 6, 50), 0xff4d6d, { p: [0, 0, z] }); w.add(new THREE.TorusGeometry(R * .55, .08, 5, 36), 0xffd23f, { p: [0, 0, z] }); for (let i = 0; i < N; i++) { const a = i / N * 6.2832; w.beam(V(0, 0, z), V(Math.cos(a) * R, Math.sin(a) * R, z), .07, 0xf4f4f8, { seg: 5 }); w.sph(.16, bright[i % 6], Math.cos(a) * R, Math.sin(a) * R, z * 1.12, { mat: 'glow', d: 1, j: 0 }); w.sph(.12, 0xfff3c0, Math.cos(a + .31) * R, Math.sin(a + .31) * R, z * 1.12, { mat: 'glow', d: 0, j: 0 }); } }
  for (let i = 0; i < N; i++) { const a = i / N * 6.2832; w.beam(V(Math.cos(a) * R, Math.sin(a) * R, -1), V(Math.cos(a) * R, Math.sin(a) * R, 1), .06, 0x999999, { seg: 5 }); } w.build();
  // cabins: floor .9 deep under the axle, open sides so you see everything
  const cb = new Builder(new THREE.Group()); cb.box(1.7, .1, 1.5, 0xffffff, 0, -1.75, 0, { c: false, j: 0 }); for (const s of [-1, 1]) { cb.box(1.7, .55, .08, 0xffffff, 0, -1.45, s * .75, { c: false, j: 0 }); cb.box(.08, .55, 1.5, 0xffffff, s * .85, -1.45, 0, { c: false, j: 0 }); for (const t of [-1, 1]) cb.beam(V(s * .8, -1.7, t * .7), V(s * .8, -.35, t * .7), .035, 0xdddddd); } cb.add(new THREE.ConeGeometry(1.35, .5, 4), 0xffffff, { p: [0, -.1, 0], r: [0, Math.PI / 4, 0], j: 0 }); cb.build();
  const cabs = new THREE.InstancedMesh(cb.zone.children[0].geometry, M.lit, N), O = new THREE.Object3D(), col = new THREE.Color(); for (let i = 0; i < N; i++) cabs.setColorAt(i, col.set(bright[i % 6])); cabs.frustumCulled = false; Z.add(cabs);
  const om = 6.2832 / 46; let ang = 0, mine = 0; const seat = i => { const a = ang + i / N * 6.2832; return [Math.cos(a) * R, CY + Math.sin(a) * R, CZ]; };
  B.box(4, .3, 2.4, 0xb27c4a, 0, .15, CZ + 2.9); B.box(2.4, 2.6, 1.6, 0xd1408a, 4.6, 1.3, -2.6); B.add(new THREE.ConeGeometry(2, 1, 4), 0xffd23f, { p: [4.6, 3.1, -2.6], r: [0, Math.PI / 4, 0] });
  put(Z, sign(2.2, 1, ['FERRIS WHEEL', { t: '£1 a ride', c: '#7dff8a' }], { px: 384, bg: '#5b1840' }), 4.6, 1.75, -1.77);
  button(Z, B, 3, -1.6, 0xff4d6d, () => { if (G.player.mode !== 'free' || !G.pay(1, 'the ferris wheel')) return; const a = -Math.PI / 2; mine = Math.round((a - ang) / 6.2832 * N); G.toast('Enjoy the view!\nHold B or Y to get off early', 4); ang = a - mine / N * 6.2832; ride(() => { const s = seat(mine); return toWorld(Z, s[0], s[1] - .95, s[2]); }, 46, toWorld(Z, 0, .8, 0), Z.rotation.y + Math.PI); });
  // carousel
  const car = new THREE.Group(); car.position.set(-11, 0, -1); Z.add(car); const c = new Builder(car); c.cyl(4, 4.1, .3, 0xffd23f, 0, .3, 0, { c: false, seg: 24 }); c.cyl(.7, .7, 4, 0xff4d6d, 0, 2.3, 0, { c: false, seg: 14 }); for (let i = 0; i < 12; i++) { const s = new THREE.CylinderGeometry(.01, 4.4, 1.4, 3, 1, false, i / 12 * 6.2832, 6.2832 / 12); c.add(s, i % 2 ? 0xffffff : 0xff4d6d, { p: [0, 5, 0], j: 0 }); } const st = [];
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.2832, x = Math.cos(a) * 3, z = Math.sin(a) * 3; c.cyl(.04, .04, 4, 0xf5c02c, x, 2.4, z, { c: false }); const tb = new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(V(0, .5, -.9), V(0, -.35, 0), V(0, .5, .9)), 8, .24, 7); c.add(tb, 0xf6cf1f, { p: [x, 1, z], r: [0, -a, 0] }); if (i) { const m = frozen([0xd98a3d, 0x2262e0, 0xf56bb4, 0x2fa336, 0x9a9a9a][i - 1], [null, wearOf('footy'), null, wearOf('pirate'), wearOf('chef')][i - 1], i % 2 === 0, .9); m.rotateY(-a); m.translate(x, 1.12, z); c.raw(m); } st.push(a); } c.build();
  B.cyl(4, 4.1, .28, 0, -11, .3, -1, { hide: true, seg: 24 }); B.cyl(.8, .8, 4, 0, -11, 2, -1, { hide: true }); let ca = 0; put(Z, sign(1.8, .8, ['BANANA CAROUSEL', { t: '£1 a ride', c: '#7dff8a' }], { px: 384, bg: '#5b1840' }), -8, 1.6, 4.3); B.cyl(.04, .04, 1.4, 0x444444, -8, .7, 4.25);
  button(Z, B, -8, 4.8, 0xffd23f, () => { if (G.player.mode !== 'free' || !G.pay(1, 'the carousel')) return; ride(() => { const a = -ca + st[0]; return toWorld(Z, -11 + Math.cos(a) * 3, 1.75, -1 + Math.sin(a) * 3); }, 24, toWorld(Z, -6, .8, 5.5), Z.rotation.y + Math.PI / 2); });
  // strength bell
  const HX = 11, HZ = 1; B.box(1.1, 6.4, .3, 0x2262e0, HX, 3.2, HZ - .8); B.box(.16, 5.4, .06, 0xffffff, HX, 3.1, HZ - .62, { c: false }); for (let i = 0; i < 6; i++) B.box(.5, .06, .08, bright[i], HX, .9 + i * .85, HZ - .62, { c: false }); B.sph(.34, 0xffd23f, HX, 6.1, HZ - .6, { mat: 'metal', smooth: true, d: 2 }); B.cyl(.5, .55, .3, 0x333333, HX, .15, HZ + .2); B.cyl(.4, .4, .08, 0xff3b30, HX, .34, HZ + .2, { c: false });
  const puck = new THREE.Mesh(new THREE.BoxGeometry(.4, .22, .16), new THREE.MeshLambertMaterial({ color: 0xff3b30, emissive: 0x661100 })); puck.position.set(HX, .7, HZ - .5); Z.add(puck); let sh = null, armed = false; put(Z, sign(2, 1, ['RING THE BELL!', { t: '£1 a go - win £5', c: '#7dff8a' }, { t: 'Pay, then SMASH the red pad', s: .8 }], { px: 448, bg: '#123a7a' }), HX - 2, 1.6, HZ - .6); B.cyl(.04, .04, 1.2, 0x444444, HX - 2, .6, HZ - .65);
  button(Z, B, HX - 2, HZ, 0x35c9ff, () => { if (armed || sh) return G.toast('SMASH the red pad!'); if (G.pay(1, 'a go')) { armed = true; G.toast('SMASH the red pad!'); } }); const pad = toWorld(Z, HX, .4, HZ + .2);
  // stalls and strings of lights
  const stall = (x, z, a, b2, tx) => { B.box(3, 1, 1.4, a, x, .5, z); for (const s of [-1, 1]) B.cyl(.05, .05, 2.6, 0xffffff, x + s * 1.4, 1.3, z + .6); for (let i = 0; i < 6; i++) B.box(.52, .1, 1.9, i % 2 ? 0xffffff : b2, x - 1.3 + i * .52, 2.65, z + .1, { r: [.2, 0, 0], c: false }); put(Z, sign(2.6, .5, [tx], { px: 384, bg: '#fff', color: '#c0246b' }), x, .55, z + .71); for (let i = 0; i < 5; i++) B.sph(.17, bright[i], x - 1.1 + i * .55, 1.18, z, { j: 0 }); };
  stall(-5.5, 10.5, 0xff8a1e, 0xff4d6d, 'CANDY FLOSS'); stall(9, 9.5, 0x35c9ff, 0xb57bff, 'TOFFEE APPLES'); stall(13, 6, 0x7dd36a, 0xff8a1e, 'POPCORN');
  const pole = [[-13, 8], [-3, 13.5], [4, 13.5], [14, 9], [14.5, -4], [-15.5, -6]]; pole.forEach(([x, z], i) => { B.cyl(.07, .09, 4.4, 0xffffff, x, 2.2, z); if (i > 4 || i === 1) return; const [x2, z2] = pole[i + 1]; for (let k = 1; k < 9; k++) { const f = k / 9; B.sph(.1, bright[k % 6], x + (x2 - x) * f, 4.3 - Math.sin(f * Math.PI) * .8, z + (z2 - z) * f, { mat: 'glow', d: 0, j: 0 }); } });
  B.box(.5, 5, .5, 0xd1408a, -3, 2.5, 17); B.box(.5, 5, .5, 0xd1408a, 3, 2.5, 17); put(Z, sign(6.4, 1.3, ['FUNFAIR'], { px: 512, bg: '#d1408a', color: '#ffe14a', double: true }), 0, 5.2, 17); B.build();
  G.updaters.push((dt, T) => {
    if (!Z.visible) return; ang += om * dt; wheel.rotation.z = ang; for (let i = 0; i < N; i++) { O.position.set(...seat(i)); O.rotation.z = Math.sin(T * 1.3 + i) * .02; O.updateMatrix(); cabs.setMatrixAt(i, O.matrix); } cabs.instanceMatrix.needsUpdate = true; ca += dt * .42; car.rotation.y = ca;
    if (armed) for (const h of G.player.hands) { const near = h.pos.distanceTo(pad) < .52, sp = G.player.vr ? h.speed : (G.player.punchT[h.i] > 0 ? 3 + Math.random() * 3 : 0); if (near && sp > 1.3) { armed = false; sh = { t: 0, top: clamp(sp / 4.2, .15, 1) }; G.audio.play('slam'); G.player.buzz(h.i, 1, 120); break; } }
    if (sh) { sh.t += dt; const k = sh.t < .5 ? Math.sin(sh.t / .5 * Math.PI / 2) : Math.max(0, 1 - (sh.t - .5) * 1.4); puck.position.y = .7 + k * sh.top * 5.1; if (sh.t > .5 && !sh.d) { sh.d = 1; if (sh.top >= 1) { G.audio.play('bell'); G.earn(5); G.toast('DING! You win £5!', 3); burst(toWorld(Z, HX, 6, HZ), 50, bright, 3, 1.3); } else G.toast(['Weedy! Hit it harder', 'Not bad...', 'So close!'][Math.min(2, Math.floor(sh.top * 3))], 2); } if (sh.t > 1.4) sh = null; }
  });
}
