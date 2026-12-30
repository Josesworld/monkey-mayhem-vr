// The Rope to Space: a rope from the waterpark up to a space station, then a one-million-foot slide home
// with leaks to catch and fix, and three little shops on the way to find glue and sellotape in.
import * as THREE from 'three';
import { G, V, H0, M, Builder, zone, sign, put, button, toLocal, toWorld, burst, clamp, lerp, rnd } from './core.js';
import { frozen, wearOf } from './monkey.js';

const FEET = 1000000, PRIZE = 50, ROPE = 30; // ROPE = real height of the rope in metres (it feels taller!)
const SPEED = 12, SLOW = 6;                  // slide speed, and speed near a leak, in metres a second
// Each stretch of slide: colour, and how far along (0 to 1) it springs a leak. You need one repair for every leak
const RIDE = [{ c: 0xb14dff, leaks: [.55] }, { c: 0x2f8bff, leaks: [.36, .74] }, { c: 0xff5c8a, leaks: [.32, .72] }, { c: 0xffa31a, leaks: [.25, .52, .8] }];
const STOPS = [{ n: 'SPACE STATION', bg: '#1a2433', floor: 0xaab6c4, wear: 'astro' }, { n: 'MOON MART', bg: '#4a3a7a', floor: 0xd9d4bd, wear: 'wizard' }, { n: 'CLOUD CORNER SHOP', bg: '#1d6fd1', floor: 0xffffff, wear: 'chef' }, { n: 'BALLOON BAZAAR', bg: '#c0392b', floor: 0xe9b872, wear: 'king' }];
const D = Math.PI / 180, RAD = 45, ARC = 300 * D, GAP = 20 * D, DROP = 74, TOP = 300, HALF = 7.85; // the slide winds round and round a big empty middle

export function buildSpace() {
  const Z = zone('space', 180, 1500), B = new Builder(Z), P = () => G.player;
  const polar = (a, r, y) => V(Math.cos(a) * r, y, Math.sin(a) * r);
  // ---------- stops: a platform with a shop on it ----------
  const stops = STOPS.map((d, i) => {
    const a = i * (ARC + GAP) - GAP / 2, g = new THREE.Group(); g.position.copy(polar(a, RAD, TOP - i * DROP)); g.rotation.y = -a; Z.add(g); g.updateWorldMatrix(true, false); g.inv = g.matrixWorld.clone().invert(); g.name = 'stop' + i;
    return { ...d, i, g, need: RIDE[i].leaks.length };
  });
  const local = (st, x, y, z) => V(x, y, z).applyQuaternion(st.g.quaternion).add(st.g.position);
  // ---------- the slide ----------
  const K = 7, R = .8, legs = RIDE.map((d, i) => {
    const a0 = i * (ARC + GAP), pts = []; pts.push(local(stops[i], 0, .5, 5.6), local(stops[i], 0, .5, 7.4)); const last = i === 3, y0 = TOP - i * DROP;
    for (let k = 1; k < 24; k++) { const t = k / 24, w = Math.sin(t * Math.PI); pts.push(polar(a0 + t * ARC, RAD + Math.sin(t * Math.PI * 5) * 8 * w, y0 + .5 - DROP * lerp(t, t * t * (3 - 2 * t), .7) + Math.sin(t * Math.PI * 9) * 1.6 * w)); }
    if (last) pts.push(polar(a0 + ARC, RAD, y0 - DROP + 1)); else pts.push(local(stops[i + 1], 0, .9, -7.6), local(stops[i + 1], 0, .8, -5.8));
    const c = new THREE.CatmullRomCurve3(pts, false, 'centripetal'), len = c.getLength(); c.arcLengthDivisions = 600; c.updateArcLengths(); const n = Math.ceil(len / 1.15), pos = [], col = [], idx = [], C = new THREE.Color(d.c), C2 = C.clone().lerp(new THREE.Color(0xffffff), .35), W = new THREE.Color(0xd8f4ff), t = V(), side = V(), up = V();
    for (let k = 0; k <= n; k++) { const p = c.getPointAt(k / n); c.getTangentAt(k / n, t); side.set(-t.z, 0, t.x).normalize(); up.crossVectors(side, t).normalize(); for (let j = 0; j <= K; j++) { const an = Math.PI * (j / K) * 1.16 - .25, x = Math.cos(an) * R, y = -Math.sin(an) * R; pos.push(p.x + side.x * x + up.x * y, p.y + .36 + side.y * x + up.y * y, p.z + side.z * x + up.z * y); const q = j > 2 && j < 5 ? W : k % 6 < 3 ? C : C2; col.push(q.r, q.g, q.b); } if (k < n) for (let j = 0; j < K; j++) { const q = k * (K + 1) + j; idx.push(q, q + 1, q + K + 1, q + 1, q + K + 2, q + K + 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); B.raw(g.toNonIndexed(), 'lit2');
    return { i, c, len, leaks: [] };
  });
  const total = legs.reduce((a, l) => a + l.len, 0); legs.forEach((l, i) => { l.from = legs.slice(0, i).reduce((a, q) => a + q.len, 0); });
  // where things are along the slide: out = away from the middle, up = above
  const T1 = V(), at = (i, t, out = 0, up = 0) => { const p = legs[i].c.getPointAt(clamp(t, 0, 1)), h = Math.hypot(p.x, p.z) || 1; return V(p.x + p.x / h * out, p.y + up, p.z + p.z / h * out); };
  const frame = (i, u) => { const l = legs[i], e = clamp(u / l.len, 0, 1), p = l.c.getPointAt(e), t = l.c.getTangentAt(e, V()), side = V(-t.z, 0, t.x).normalize(); return { p, t, side, up: V().crossVectors(side, t).normalize() }; };
  const basis = new THREE.Matrix4(), turn = f => new THREE.Quaternion().setFromRotationMatrix(basis.makeBasis(f.side.clone().negate(), f.up, f.t.clone())); // +z = down the slide
  // leaks, with handlebars on both walls before each one
  for (const l of legs) for (const fr of RIDE[l.i].leaks) {
    const u = fr * l.len; for (let k = 0; k < 6; k++) { const f = frame(l.i, u - 2 - k * 2.5), q = turn(f); for (const s of [-1, 1]) { const o = f.p.clone().addScaledVector(f.side, s * .8).addScaledVector(f.up, .56), e = f.t.clone().multiplyScalar(.5); B.beam(o.clone().sub(e), o.clone().add(e), .04, 0xffe14a, { mat: 'glow', j: 0 }); for (const w of [-.45, .45]) { const a = o.clone().addScaledVector(f.t, w); B.beam(a, a.clone().addScaledVector(f.up, -.2), .025, 0xffffff, { seg: 5, j: 0 }); } } }
    const f = frame(l.i, u), g = new THREE.Group(); g.position.copy(f.p).addScaledVector(f.up, -.4); g.quaternion.copy(turn(f)); Z.add(g); const hole = new THREE.Group(), fix = new THREE.Group(); g.add(hole, fix); let b = new Builder(hole); b.cyl(.34, .34, .02, 0x0b1a2a, 0, .02, 0, { c: false, seg: 9, j: 0, mat: 'glow' }); b.add(new THREE.TorusGeometry(.38, .035, 6, 14), 0xff3a2a, { p: [0, .04, 0], r: [Math.PI / 2, 0, 0], mat: 'glow', j: 0 }); for (let k = 0; k < 6; k++) { const a = k * 1.05 + .3; b.box(.03, .015, .3, 0x0b1a2a, Math.sin(a) * .5, .04, Math.cos(a) * .5, { r: [0, a, 0], c: false, mat: 'glow', j: 0 }); } b.build();
    b = new Builder(fix); b.sph(.45, 0xffffff, 0, .02, 0, { s: [1, .16, 1], d: 2, smooth: true, j: 0 }); for (const r of [.7, -.7]) b.box(1.1, .03, .2, 0xe8c77a, 0, .09, 0, { r: [0, r, 0], c: false, j: 0 }); b.build(); fix.visible = false; l.leaks.push({ u, hole, fix, g, done: false });
  }
  // ---------- shop fittings ----------
  const stock = [0xe5322d, 0xf6cf1f, 0x2fa336, 0x2262e0, 0xff8a1e, 0xb57bff, 0x35c9ff, 0xf56bb4];
  for (const st of stops) {
    const g = st.g, b = new Builder(g), dark = new THREE.Color(st.floor).multiplyScalar(.7).getHex(); b.box(12.6, .5, 14.2, st.floor, 0, -.25, 0, { j: .05 }); b.box(12.9, .25, 14.5, dark, 0, -.45, 0, { c: false });
    for (const s of [-1, 1]) { b.box(.14, .9, 14, 0xffffff, s * 6.2, .45, 0, { j: 0 }); for (const x of [-3.7, 3.7]) b.box(4.8, .9, .14, 0xffffff, x, .45, s * 7, { j: 0 }); b.cyl(.1, .1, 3.6, dark, s * 6.1, 1.8, 6.9); b.cyl(.1, .1, 3.6, dark, s * 6.1, 1.8, -6.9); }
    st.spots = []; for (const s of [-1, 1]) { b.box(.12, 1.75, 7.6, dark, s * 5.95, .87, -.4); for (let k = 0; k < 3; k++) { const y = .16 + k * .52; b.box(.75, .07, 7.6, 0xb27c4a, s * 5.55, y, -.4); for (let q = 0; q < 9; q++) { const z = -3.9 + q * .88, c = stock[(q * 3 + k * 5 + (s > 0 ? 2 : 0) + st.i) % 8], ty = (q + k + st.i) % 4; if (q % 2 && q < 8) st.spots.push([s * 5.42, y + .15, z]); else if (ty === 0) b.box(.3, .3, .34, c, s * 5.6, y + .19, z, { c: false }); else if (ty === 1) b.cyl(.13, .13, .28, c, s * 5.6, y + .18, z, { c: false }); else if (ty === 2) b.sph(.16, c, s * 5.6, y + .19, z, { d: 1 }); else { b.cyl(.09, .13, .22, c, s * 5.6, y + .15, z, { c: false }); b.cyl(.04, .05, .1, 0xffffff, s * 5.6, y + .31, z, { c: false }); } } } }
    for (const [x, z, h] of [[-2.7, 1.8, .8], [2.8, 2.6, .7], [-3, -2.6, .7], [2.3, -.2, .6]]) { b.box(1, h, 1, 0xb98a5a, x, h / 2, z, { j: .1 }); b.box(1.04, .08, 1.04, 0x8a5a34, x, h * .5, z, { c: false }); st.spots.push([x * 1.32, .14, z - .05], [x, h + .13, z]); }
    // till and shopkeeper
    b.box(1.8, .75, .7, dark, 3.6, .37, -5.1); b.box(.4, .3, .35, 0x2b2f38, 4, .9, -5.1, { c: false }); const kp = frozen([0x9a9a9a, 0x8a63d2, 0xd98a3d, 0x7a4a25][st.i], wearOf(st.wear), true, 1.3); kp.rotateY(Math.PI); kp.translate(3.5, .35, -6.05); b.raw(kp); b.box(1, .35, .8, 0x8a5a34, 3.5, .17, -6.05);
    put(g, sign(1.5, .5, ['CAN\'T FIND ANY?', { t: 'Buy glue £3', c: '#7dff8a', s: 1.2 }], { px: 320 }), 3.1, 1.25, -4.72); const bt = button(g, b, 2.2, -4.6, 0x35c759, () => { if (S.stop !== st.i || S.bag >= st.need) return G.toast('You have enough for the next slide.\nSave your money!'); if (G.pay(3, 'glue')) { S.bag++; gate(); G.toast('Glue bought!'); } }); bt.zone = Z;
    // signs: the shop's name as you arrive, and how many repairs you still need by the next slide
    put(g, sign(5.6, 1.05, [st.n], { px: 512, bg: st.bg, color: '#ffe14a', edge: '#ffffff', double: true }), 0, 3.3, 6.9, Math.PI); b.box(12.4, .16, .16, dark, 0, 3.7, 6.95, { c: false }); st.lab = put(g, sign(3, 1.05, ['...'], { px: 448, bg: '#14202e', edge: '#ffd23f' }), 0, 2.25, 6.88, Math.PI);
    if (st.i === 0) { for (const s of [-1, 1]) { b.cyl(.5, .5, 5, 0xd5dbe2, s * 9.5, .3, 0, { r: [0, 0, Math.PI / 2], c: false, seg: 14 }); b.box(5, .08, 9, 0x1c3f9a, s * 13.5, .3, 0, { c: false }); for (let k = -4; k <= 4; k++) b.box(5, .1, .06, 0xcfe0ff, s * 13.5, .31, k, { c: false }); } }
    if (st.i === 1) for (let k = 0; k < 16; k++) { const a = k * .39; b.sph(1.7 + rnd(.8), 0xd9d4bd, Math.cos(a) * 6.6, -1.5, Math.sin(a) * 7.4, { d: 1, j: .12 }); if (k % 3 === 0) b.add(new THREE.TorusGeometry(.4, .09, 6, 12), 0xb8b298, { p: [Math.cos(a) * 3.6, .02, Math.sin(a) * 4.4], r: [Math.PI / 2, 0, 0] }); }
    if (st.i === 2) for (let k = 0; k < 26; k++) { const a = k * .245; b.sph(1.4 + rnd(1), 0xffffff, Math.cos(a) * 7.3, -1.2 - rnd(.6), Math.sin(a) * 8.1, { d: 2, smooth: true, j: 0 }); }
    if (st.i === 3) for (const x of [-6.4, 6.4]) for (const z of [-7.2, 0, 7.2]) { const c = stock[Math.floor(rnd(8))]; b.beam(V(x, .2, z), V(x * 1.15, 7, z * 1.1), .025, 0xffffff, { seg: 4 }); b.sph(1.7, c, x * 1.2, 8.8, z * 1.15, { d: 2, smooth: true, j: 0, s: [1, 1.2, 1] }); }
    b.build();
  }
  // glue and sellotape: a few of each, moved to new hiding places every time
  const item = tape => { const g = new THREE.Group(), b = new Builder(g); if (tape) { b.add(new THREE.TorusGeometry(.09, .035, 8, 18), 0xe8c77a, { j: 0 }); b.add(new THREE.TorusGeometry(.062, .012, 6, 16), 0x2262e0, { j: 0 }); } else { b.cyl(.055, .06, .17, 0xffffff, 0, 0, 0, { c: false, j: 0, seg: 12 }); b.cyl(.058, .062, .07, 0x2262e0, 0, -.01, 0, { c: false, j: 0, seg: 12 }); b.cyl(.012, .04, .08, 0xff5a14, 0, .125, 0, { c: false, j: 0 }); } b.build(); Z.add(g); g.visible = false; g.scale.setScalar(1.25); return g; };
  const items = [0, 1, 2, 3, 4].map(i => ({ g: item(i % 2), tape: i % 2, on: false })), held = [item(0), item(1)];

  // ---------- things to see on the way down ----------
  const things = [], mover = (make, step) => { const g = new THREE.Group(), b = new Builder(g); make(b); b.build(); Z.add(g); things.push({ g, step }); return g; }, big = (r, c, p, o = {}) => B.sph(r, c, p.x, p.y, p.z, { d: 3, smooth: true, j: 0, ...o });
  const planet = (p, r, c, ringC) => { big(r, c, p); for (let k = 0; k < 7; k++) { const v = V(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize().multiplyScalar(r * .93); B.sph(r * (.12 + rnd(.16)), new THREE.Color(c).multiplyScalar(.8).getHex(), p.x + v.x, p.y + v.y, p.z + v.z, { d: 2, smooth: true, j: 0 }); } if (ringC) for (const k of [1.45, 1.7]) B.add(new THREE.TorusGeometry(r * k, r * .07, 4, 48), ringC, { p: p.toArray(), r: [1.2, .3, 0], s: [1, 1, .3], j: 0 }); };
  const monkey = (p, wear, s, fur = 0x9a6a3a, ry = 0) => { const g = frozen(fur, wearOf(wear), true, s); g.rotateY(ry); g.translate(p.x, p.y, p.z); B.raw(g); };
  // hoops round the slide, with a star gate, a doughnut and a rainbow among them
  for (const l of legs) for (let k = 1; k < 9; k++) { if (RIDE[l.i].leaks.some(q => Math.abs(q - k / 9) < .07)) continue; const f = frame(l.i, k / 9 * l.len), e = new THREE.Euler().setFromQuaternion(turn(f), 'YXZ'), o = f.p.clone().addScaledVector(f.up, .5); if (k === 5 && l.i === 1) { B.add(new THREE.TorusGeometry(4, 1.5, 12, 30), 0xd9a55a, { p: o.toArray(), r: [e.x, e.y, e.z], j: 0 }); B.add(new THREE.TorusGeometry(4, 1.35, 12, 30), 0xff7ac0, { p: o.clone().addScaledVector(f.t, -.35).toArray(), r: [e.x, e.y, e.z], j: 0 }); } else if (l.i === 2 && k === 2) [0xe5322d, 0xff8a1e, 0xf6cf1f, 0x2fa336, 0x2262e0, 0x7d34c9].forEach((c, j) => B.add(new THREE.TorusGeometry(8 - j * .7, .36, 6, 40, Math.PI), c, { p: o.clone().addScaledVector(f.up, -2).toArray(), r: [e.x, e.y, e.z], mat: 'glow', j: 0 })); else B.add(new THREE.TorusGeometry(2.3, .1, 6, 26), stock[(k + l.i * 3) % 8], { p: o.toArray(), r: [e.x, e.y, e.z], mat: 'glow', j: 0 }); }
  // 1: deep space
  const moon = V(0, TOP - 34, 0); big(15, 0xe2ddc4, moon); for (let k = 0; k < 14; k++) { const v = V(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize(), q = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), v), 'YXZ'), w = v.multiplyScalar(14.9).add(moon); B.add(new THREE.TorusGeometry(1 + rnd(1.6), .3, 6, 16), 0xbdb79c, { p: w.toArray(), r: [q.x, q.y, q.z], j: 0 }); } monkey(V(0, moon.y + 14.9, 0), 'astro', 5); B.cyl(.12, .12, 9, 0xffffff, 4, moon.y + 18, 0, { c: false }); B.box(4, 2.4, .1, 0xf6cf1f, 6, moon.y + 21, 0, { c: false });
  planet(at(0, .3, 75, 14), 17, 0xff8a4d, 0xffd9a0); planet(at(0, .72, 60, -14), 10, 0x4dd6c8); planet(at(1, .15, 85, 12), 14, 0xb57bff, 0xf5b5ff); planet(at(0, .5, 120, 40), 11, 0xe5534d);
  for (let k = 0; k < 34; k++) { const p = at(0, .38 + (k % 17) * .011, (k % 2 ? 1 : -1) * (5 + rnd(13)), rnd(-7, 9)); B.sph(.5 + rnd(1.7), [0x8d8478, 0x6f675e, 0xa39a8a][k % 3], p.x, p.y, p.z, { d: 1, j: .25, s: [1, .8, 1.1] }); }
  for (const [t, o, u, w] of [[.12, 6, 3, 'astro'], [.2, -7, 1, 'hero'], [.62, 6, 2, 'astro'], [.85, -6, 3, 'mecha']]) monkey(at(0, t, o, u), w, 2.6, 0xd98a3d, t * 20);
  { const p = at(0, .78, 14, 5); B.cyl(1.2, 1.2, 7, 0xf2f4f8, p.x, p.y, p.z, { c: false, r: [0, 0, .5], seg: 16 }); B.add(new THREE.ConeGeometry(1.2, 2.6, 16), 0xe5322d, { p: [p.x - Math.sin(.5) * 4.8, p.y + Math.cos(.5) * 4.8, p.z], r: [0, 0, .5], j: 0 }); B.add(new THREE.ConeGeometry(.9, 3.4, 10), 0xffa42e, { p: [p.x + Math.sin(.5) * 5, p.y - Math.cos(.5) * 5, p.z], r: [0, 0, .5 + Math.PI], mat: 'glow', j: 0 }); for (const s of [-1, 1]) B.box(.2, 2, 1.8, 0xe5322d, p.x + Math.sin(.5) * 2.6 + s * 1.2, p.y - Math.cos(.5) * 2.6, p.z, { r: [0, 0, .5], c: false }); }
  // 2: the edge of space: giant banana, space cow, northern lights
  { const p = at(1, .28, 26, 6); B.add(new THREE.TorusGeometry(9, 2, 10, 24, 2.3), 0xf6cf1f, { p: p.toArray(), r: [.4, .8, .3], j: .03 }); }
  { const p = at(1, .62, 8, 3); B.sph(1.3, 0xffffff, p.x, p.y, p.z, { d: 2, smooth: true, s: [1.5, 1, 1], j: 0 }); for (const [x, y, z] of [[.6, .7, .7], [-.8, .4, .8], [-.3, .9, -.6], [.9, .1, -.9]]) B.sph(.5, 0x222222, p.x + x, p.y + y, p.z + z, { d: 1, j: 0 }); B.sph(.7, 0xffffff, p.x + 2.2, p.y + .8, p.z, { d: 2, smooth: true, j: 0 }); B.sph(.4, 0xffb0c0, p.x + 2.75, p.y + .6, p.z, { d: 2, smooth: true, j: 0 }); for (const s of [-1, 1]) { B.sph(.09, 0x111111, p.x + 2.6, p.y + 1.1, p.z + s * .3, { j: 0 }); for (const x of [-1.1, 1]) B.cyl(.16, .14, 1.2, 0xffffff, p.x + x, p.y - 1.2, p.z + s * .5, { c: false, r: [s * .3, 0, x * .3] }); } B.sph(1.35, 0xbfe8ff, p.x + 2.2, p.y + .8, p.z, { d: 1, j: 0, s: [.05, 1, 1] }); }
  for (let j = 0; j < 3; j++) for (let k = 0; k < 26; k++) { const p = polar(1.6 + k * .06 + j * 1.5, 100 + Math.sin(k * .7 + j) * 7, 225 + j * 7); B.box(6.2, 26 + Math.sin(k * .9) * 6, .3, [0x2ee6a0, 0x35b8ff, 0xb14dff][j], p.x, p.y, p.z, { r: [0, -(1.6 + k * .06 + j * 1.5) + Math.PI / 2, 0], c: false, mat: 'glow', j: .2 }); }
  // 3: sky: clouds, a castle on a cloud, a banner plane
  const cloud = (p, s) => { for (let k = 0; k < 5; k++) B.sph(s * (.6 + rnd(.5)), 0xffffff, p.x + (k - 2) * s * .75, p.y + rnd(-.25, .25) * s, p.z + rnd(-.5, .5) * s, { d: 2, smooth: true, j: 0, s: [1, .7, 1] }); };
  for (let k = 0; k < 16; k++) cloud(at(2, .06 + k * .06, (k % 2 ? 1 : -1) * (9 + rnd(16)), rnd(-8, 7)), 2 + rnd(2.6)); for (let k = 0; k < 9; k++) cloud(at(3, k * .11, (k % 2 ? 1 : -1) * (14 + rnd(18)), rnd(-5, 12)), 2 + rnd(2));
  { const y = 122; cloud(V(0, y - 6, 0), 13); cloud(V(3, y - 7, 9), 9); B.box(12, 9, 12, 0xf5d6ea, 0, y + 1, 0, { c: false }); for (const x of [-1, 1]) for (const z of [-1, 1]) { B.cyl(2, 2.2, 15, 0xffe9f5, x * 6.5, y + 3, z * 6.5, { c: false, seg: 12 }); B.add(new THREE.ConeGeometry(2.9, 5.5, 12), 0xb14dff, { p: [x * 6.5, y + 13.2, z * 6.5], j: 0 }); for (const a of [0, 1.57, 3.14, 4.71]) B.box(.9, 1.6, .2, 0x4a2a6a, x * 6.5 + Math.sin(a) * 2.05, y + 6, z * 6.5 + Math.cos(a) * 2.05, { r: [0, a, 0], c: false }); } B.cyl(2.8, 2.8, 12, 0xffe9f5, 0, y + 10, 0, { c: false, seg: 12 }); B.add(new THREE.ConeGeometry(4, 7, 12), 0xff5c8a, { p: [0, y + 19.4, 0], j: 0 }); }
  // 4: nearly home: a giant duck, and the island far below
  { const p = at(3, .4, -24, 4); big(5, 0xf6cf1f, p, { s: [1.3, .85, 1] }); big(3.2, 0xf6cf1f, V(p.x + 4.2, p.y + 5.4, p.z)); B.add(new THREE.ConeGeometry(1.2, 2.4, 10), 0xff8a1e, { p: [p.x + 7.8, p.y + 5.2, p.z], r: [0, 0, -Math.PI / 2], s: [1, 1, .9], j: 0 }); for (const s of [-1, 1]) B.sph(.5, 0x111111, p.x + 6.2, p.y + 6.6, p.z + s * 1.9, { d: 2, j: 0 }); }
  B.build();
  // Earth, big and round from up here, with our island on top
  { const g = new THREE.IcosahedronGeometry(600, 24), a = g.attributes.position, col = new Float32Array(a.count * 3), c = new THREE.Color(), v = V(); for (let i = 0; i < a.count; i += 3) { v.set(0, 0, 0); for (let j = 0; j < 3; j++) v.add(T1.fromBufferAttribute(a, i + j)); v.divideScalar(1800); const n = Math.sin(v.x * 9 + 1) * Math.cos(v.z * 8) + Math.sin(v.y * 11 + v.x * 5) * .7 + Math.sin(v.z * 17 + v.x * 13) * .3, d = Math.hypot(v.x, v.z); c.set(d < .075 && v.y > 0 ? (d > .06 ? 0xf1dca0 : 0x55b04a) : d < .2 && v.y > 0 ? 0x2a9fd6 : n > .75 ? 0x4aa350 : n > .62 ? 0xe6d08f : 0x2384cf); for (let j = 0; j < 3; j++) c.toArray(col, (i + j) * 3); } g.setAttribute('color', new THREE.BufferAttribute(col, 3)); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false })); m.position.y = -622; Z.add(m); }
  // moving things
  const spinRound = (r, y, sp, a0 = 0, bob = 1) => (g, T) => { const a = a0 + T * sp; g.position.set(Math.cos(a) * r, y + Math.sin(T * 1.3 + a0) * bob, Math.sin(a) * r); g.rotation.y = -a + (sp > 0 ? 0 : Math.PI); };
  for (let k = 0; k < 3; k++) mover(b => { b.sph(2, 0xc9d0dc, 0, 0, 0, { s: [1.6, .3, 1.6], d: 2, smooth: true, j: 0 }); b.sph(1.1, 0x9dff57, 0, .5, 0, { d: 2, smooth: true, j: 0 }); for (const s of [-1, 1]) b.sph(.16, 0x111111, s * .35, .8, .95, { j: 0 }); for (let i = 0; i < 8; i++) b.sph(.18, stock[i], Math.cos(i * .785) * 2.7, -.1, Math.sin(i * .785) * 2.7, { mat: 'glow', j: 0 }); }, spinRound(38 + k * 8, TOP - 8 - k * 24, .12 + k * .03, k * 2, 2));
  mover(b => { b.cyl(.8, .4, 7, 0xe5322d, 0, 0, 0, { r: [Math.PI / 2, 0, 0], c: false }); b.box(9, .15, 1.6, 0xf6cf1f, 0, .5, .6, { c: false }); b.box(3, .12, .9, 0xf6cf1f, 0, .2, -3, { c: false }); b.box(.12, 1.4, .9, 0xf6cf1f, 0, .8, -3, { c: false }); b.box(.2, 2.6, .1, 0x333333, 0, 0, 3.6, { c: false }); b.sph(.5, 0x9a6a3a, 0, 1, .2, { d: 2 }); b.beam(V(0, 0, -3.4), V(0, 0, -7), .03, 0xffffff, { seg: 4 }); }, spinRound(58, 104, .11, 1, 1.5)).add(put(new THREE.Group(), sign(13, 2.4, ['GO MONKEY GO!'], { px: 512, bg: '#ffffff', color: '#d42a24', double: true, fog: false }), 0, 0, -13.5, Math.PI / 2).parent);
  for (let k = 0; k < 4; k++) mover(b => { b.sph(1.1, 0xffa6c0, 0, 0, 0, { s: [.85, .85, 1.25], d: 2, smooth: true, j: 0 }); b.sph(.7, 0xffa6c0, 0, .35, 1.3, { d: 2, smooth: true, j: 0 }); b.cyl(.26, .26, .3, 0xff7da3, 0, .3, 2, { r: [Math.PI / 2, 0, 0], c: false }); for (const s of [-1, 1]) { b.sph(.08, 0x111111, s * .28, .6, 1.85, { j: 0 }); b.box(2, .08, .9, 0xffffff, s * 1.6, .6, 0, { r: [0, 0, s * .4], c: false }); for (const z of [-.7, .7]) b.cyl(.16, .14, .6, 0xff7da3, s * .45, -.9, z, { c: false }); } }, spinRound(37 + k * 4, 110 - k * 11, .16, k * 1.5, 2.5));
  for (let k = 0; k < 6; k++) mover(b => { b.sph(3.2, stock[k], 0, 6, 0, { d: 2, smooth: true, j: 0, s: [1, 1.15, 1] }); b.add(new THREE.TorusGeometry(3.15, .2, 6, 24), 0xffffff, { p: [0, 6, 0], r: [Math.PI / 2, 0, 0], j: 0 }); b.box(1.6, 1.1, 1.6, 0x9c6b3f, 0, .5, 0, { c: false }); for (const x of [-.7, .7]) for (const z of [-.7, .7]) b.beam(V(x, 1, z), V(x * 2.2, 3.7, z * 2.2), .03, 0x5b4030, { seg: 4 }); const m = frozen(stock[(k + 3) % 8], null, true, 1.6); m.translate(0, 1, 0); b.raw(m); }, spinRound(62 - (k % 3) * 14, 88 - k * 11, .03 * (k % 2 ? 1 : -1), k * 1.05, 2));

  // ---------- the ride ----------
  const S = G.space = { on: false, stop: -1, bag: 0 }, hud = sign(.62, .17, ['...'], { px: 384, alpha: true, bg: 'rgba(8,14,30,.85)', fog: false }); hud.renderOrder = 85; hud.visible = false; G.scene.add(hud); let hudT = '';
  const say = (t, c = '#9fe4ff', bg) => { if (t !== hudT) { hudT = t; hud.set([{ t, c }], bg || 'rgba(8,14,30,.85)'); } };
  const gate = () => { const st = stops[S.stop]; if (!st) return; const ok = S.bag >= st.need; st.lab.set([{ t: 'REPAIRS NEEDED', s: .8 }, { t: `${Math.min(S.bag, st.need)} of ${st.need}`, s: 1.4, c: ok ? '#7dff8a' : '#ff9f43' }, { t: ok ? 'HOP ON THE SLIDE!' : 'Find glue or sellotape', s: .8, c: ok ? '#7dff8a' : '#fff' }], ok ? '#174a22' : '#14202e'); };
  const facing = g => { const d = V(0, 0, 1).transformDirection(g.matrixWorld); return Math.atan2(-d.x, -d.z); };
  function hide(st) { const free = [...st.spots], n = Math.min(5, st.need + 2); items.forEach((it, i) => { it.on = it.g.visible = i < n; if (!it.on) return; const s = free.splice(Math.floor(Math.random() * free.length), 1)[0]; it.g.position.copy(V(...s).applyMatrix4(st.g.matrix)); it.g.rotation.set(0, st.g.rotation.y + Math.PI / 2 + Math.random(), 0); it.w = V(...s).applyMatrix4(st.g.matrixWorld); }); S.look = 0; }
  function arrive(i, how) { // stand on a platform
    const st = stops[i], p = G.player; S.stop = i; S.leg = -1; S.bag = 0; S.ready = .6; for (const l of legs[i].leaks) { l.done = false; l.hole.visible = true; l.fix.visible = false; } p.mode = 'free'; p.drive = null; hud.visible = false; hide(st); gate();
    if (how === 'slid') { p.letGo(); p.hist.length = 0; p.vel.copy(V(0, 0, 1).transformDirection(st.g.matrixWorld)).multiplyScalar(3); } else p.place(toWorld(st.g, 0, .75, -3.6), facing(st.g));
  }
  S.enter = () => { if (S.busy) return; S.busy = true; G.audio.play('warp'); G.fadeTo(() => { S.busy = false; S.on = true; S.t = 0; G.world = 'space'; G.setMode('day'); G.sky(1); arrive(0); G.toast(`1,000,000 FEET UP!\nFind ${stops[0].need} repair, then slide all the way home`, 5); }); };
  S.cancel = () => { if (!S.on) return; S.on = false; S.stop = -1; S.leg = -1; hud.visible = false; for (const h of held) h.visible = false; for (const it of items) it.on = it.g.visible = false; G.world = 'island'; G.setMode('day'); };
  function finish() {
    const p = G.player, t = Math.round(S.t), best = !G.save.space || t < G.save.space; if (best) G.save.space = t; S.busy = true; p.drive = () => {}; G.audio.play('whoosh');
    G.fadeTo(() => { S.busy = false; S.cancel(); p.mode = 'free'; p.drive = null; const W = G.zones.water; p.place(toWorld(W, 0, 6.5, 5), W.rotation.y); p.vel.y = -3; G.earn(PRIZE); G.audio.play('win'); G.audio.play('cheer'); G.toast(`ONE MILLION FEET! +£${PRIZE}\nTime ${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}${best ? ' - NEW BEST!' : ''}`, 7); G.refreshRope?.(); });
  }
  function ride(i) {
    const p = G.player, l = legs[i], h0 = p.head.clone(); S.leg = i; let u = 1.4, v = 4, blend = 0, sway = 0, sv = 0, warn = null, hold = 0, fixT = 0, beep = 0, over = false; p.mode = 'slide'; G.audio.play('whoosh'); S.ev = 'ride'; const was = [false, false], at0 = [-9, -9]; let now = 0;
    p.drive = dt => {
      now += dt; const next = l.leaks.find(k => !k.done), gap = next ? next.u - u : 999, vr = p.vr; let fresh = false, holding = false;
      for (const h of p.hands) { const g = vr ? h.active && h.grip : h.i === 1 && !!p.keys.KeyE; if (g && !was[h.i]) at0[h.i] = now; was[h.i] = g; if (g) { holding = true; if (warn !== null && at0[h.i] >= warn) fresh = true; } }
      if (over) return;
      if (gap < 32 && warn === null) { warn = now; G.audio.play('alarm'); G.toast(vr ? 'LEAK AHEAD!\nHold GRIP to grab a yellow handlebar!' : 'LEAK AHEAD!\nHold E to grab a yellow handlebar!', 3); p.buzz(0, .7, 200); p.buzz(1, .7, 200); }
      if (hold) { // hanging on
        const ok = holding; if (next && ok) { v = 0; const work = vr ? p.hands.some(h => h.active && h.trig) : !!p.keys.KeyR; if (work) { fixT += dt; if (Math.random() < dt * 30) { const q = next.g.getWorldPosition(V()); burst(q, 2, [0xffffff, 0xe8c77a], 1, .3); } if ((beep -= dt) <= 0) { beep = .22; G.audio.play('blip'); p.buzz(0, .3, 60); p.buzz(1, .3, 60); } }
          say(work ? 'FIXING ' + '█'.repeat(Math.ceil(fixT / 1.6 * 8)) : vr ? 'Pull the TRIGGER to fix it!' : 'Hold R to fix it!', '#ffe14a');
          if (fixT >= 1.6) { next.done = true; next.hole.visible = false; next.fix.visible = true; S.bag--; hold = 0; fixT = 0; warn = null; v = 1; G.audio.play('win'); G.toast('LEAK FIXED!\nAway you go!', 2); burst(next.g.getWorldPosition(V()), 40, [0x7dff8a, 0xffffff, 0xffd23f], 3, .8); } }
        else if (next) { v = 1.3; say('Slipping! GRAB ON!', '#ff6b6b'); if (fresh) hold = 1; }
      } else {
        if (next && fresh && gap < 18 && gap > .5) { hold = 1; fixT = 0; v = 0; G.audio.play('clang'); p.buzz(0, 1, 150); p.buzz(1, 1, 150); G.toast('GOT IT! Hang on...', 1.5); }
        const f = l.c.getTangentAt(clamp(u / l.len, 0, 1), V()), cap = gap < 32 ? lerp(SLOW, SPEED, clamp((gap - 18) / 14, 0, 1)) : SPEED; v = clamp(v + (-f.y * 9 + 2.5 - v * .12) * dt, 1.5, 99); if (v > cap) v = lerp(v, cap, 1 - Math.exp(-4 * dt));
        if (gap < 32) say(gap < 18 ? (vr ? 'GRAB A HANDLEBAR!' : 'HOLD E NOW!') : 'LEAK AHEAD!', '#ffffff', 'rgba(190,20,20,.9)'); else say(Math.max(0, Math.round((1 - (l.from + u) / total) * FEET / 1000) * 1000).toLocaleString('en-GB') + ' feet');
      }
      u += v * dt;
      if (next && u >= next.u - .3) { over = true; S.ev = 'missed'; v = 0; G.audio.play('splash'); G.audio.play('scream'); burst(p.head, 40, [0xffffff, 0x9fe4ff, 0x4fc3f7], 3, .7); G.fadeTo(() => { arrive(i); G.toast(`WHOOSH! You went through the leak!\nBack to the ${stops[i].n}. Try again`, 5); }); return; }
      const e = clamp(u / l.len, 0, 1), c = l.c.getPointAt(e), t = l.c.getTangentAt(e, V()), t2 = l.c.getTangentAt(Math.min(1, e + .012), V()), n = Math.hypot(t.x, t.z) || 1, bend = t.x * t2.z - t.z * t2.x; sv += (-sway * 26 - sv * 5 - bend * v * 7) * dt; sway = clamp(sway + sv * dt, -.3, .3); blend = Math.min(1, blend + dt * 3);
      const tg = V(c.x - t.z / n * sway, c.y + .98 + sway * sway * .7, c.z + t.x / n * sway).applyMatrix4(Z.matrixWorld); tg.lerpVectors(h0, tg, blend); p.rig.position.add(tg.sub(p.head)); p.sync();
      const w = t.clone().transformDirection(Z.matrixWorld); hud.visible = true; hud.position.copy(p.head).addScaledVector(w, 1.25); hud.position.y -= .3; hud.lookAt(p.head);
      if (v > 3 && Math.random() < dt * 9) burst(p.head.clone().addScaledVector(w, 1.4).add(V(0, -1.2, 0)), 2, [0xffffff, 0x9fe4ff], 1.2, .3); if (v > 3 && Math.random() < dt * 4) G.audio.play('swim', 1.3);
      if (u >= l.len - .4) { if (i === 3) { over = true; finish(); } else { arrive(i + 1, 'slid'); S.ev = 'stop'; G.audio.play('bell'); const need = stops[i + 1].need; G.toast(`${stops[i + 1].n}\nFind ${need} repairs hidden in the shop!`, 4.5); } }
    };
  }
  const L = V(), W2 = V();
  G.updaters.push((dt, T) => {
    if (!S.on) return; const p = G.player; S.t += dt; for (const o of things) o.step(o.g, T); G.sky(clamp((p.head.y - 105) / 105, 0, 1));
    for (const l of legs) for (const k of l.leaks) if (!k.done && l.i === (S.leg >= 0 ? S.leg : -1)) { k.hole.scale.setScalar(1 + Math.sin(T * 9) * .12); if (k.g.getWorldPosition(W2).distanceTo(p.head) < 40 && Math.random() < dt * 40) burst(W2, 3, [0x4fc3f7, 0xffffff, 0x9fe4ff], 3.4, .7); if (Math.random() < dt * 3 && W2.distanceTo(p.head) < 16) G.audio.play('swim', 2); }
    const fixing = p.mode === 'slide' && S.leg >= 0 && S.bag > 0 && p.vr; held.forEach((g, i) => { const h = p.hands[i]; g.visible = fixing && h.active && (i === 0 || S.bag > 1); if (g.visible) { g.position.copy(toLocal(Z, h.pos, L)).add(W2.set(0, .09, 0)); } });
    if (p.mode !== 'free' || S.stop < 0) return; const st = stops[S.stop], l = toLocal(st.g, p.head, L); S.ready -= dt; S.look += dt;
    // stay on the platform
    const cx = clamp(l.x, -5.9, 5.9), cz = clamp(l.z, -6.7, 6.9); if (l.y < -1.5) return arrive(S.stop); if (cx !== l.x || cz !== l.z || l.y > 6) { const w = toWorld(st.g, cx, Math.min(l.y, 6), cz); p.rig.position.add(w.sub(p.head)); p.sync(); if (l.y > 6) p.vel.y = Math.min(0, p.vel.y); }
    // pick things up by touching them
    for (const it of items) if (it.on) { it.g.rotation.y += dt * 1.2; if (S.look > 20 && Math.random() < dt * 5) burst(it.w, 2, [0xffd23f, 0xffffff], 1, .5); /* a hint if you have been looking a while */ if (p.hands.some(h => h.active && h.pos.distanceTo(it.w) < .24) || p.head.distanceTo(it.w) < (p.vr ? .5 : 1.25)) { it.on = it.g.visible = false; S.bag++; G.audio.play('coin'); p.buzz(0, .6, 80); p.buzz(1, .6, 80); burst(it.w, 20, [0xffd23f, 0x7dff8a, 0xffffff], 2, .6); G.toast(`You found ${it.tape ? 'SELLOTAPE' : 'GLUE'}!` + (S.bag >= st.need ? '\nHop on the slide!' : `\n${st.need - S.bag} more to find`), 2.2); gate(); } }
    // hop on the next slide
    if (S.ready < 0 && Math.abs(l.x) < .85 && l.z > 5.5) { if (S.bag >= st.need) ride(S.stop); else { const w = toWorld(st.g, l.x, l.y, 5.4); p.rig.position.add(w.sub(p.head)); p.sync(); if (S.ready < -2 || S.nag === undefined) { S.nag = 1; S.ready = 0; G.toast(`Not yet! You need ${st.need - S.bag} more\nLook on the shelves and round the boxes`, 2.5); G.audio.play('nope'); } } }
  });
  S.legs = legs; S.stops = stops; S.items = items;
}

// ---------- the rope itself, inside the waterpark ----------
export function buildRope(Z, B) {
  const X = 11.6, z = 5.4, w = toWorld(Z, X, 0, z), rope = { x: w.x, z: w.z, y1: H0 + ROPE + .5, k: 3, on: true }; G.ropes.push(rope);
  B.cyl(1.7, 1.9, .16, 0x1a2433, X, .06, z, { seg: 24 }); B.add(new THREE.TorusGeometry(1.7, .06, 6, 28), 0x37e6ff, { p: [X, .16, z], r: [Math.PI / 2, 0, 0], mat: 'glow', j: 0 });
  for (let i = 0; i < ROPE; i++) { B.cyl(.055, .055, 1, [0xe5322d, 0xff8a1e, 0xf6cf1f, 0x2fa336, 0x2262e0, 0x7d34c9][i % 6], X, i + .6, z, { seg: 7, j: 0, c: false }); B.sph(.1, 0xffffff, X, i + 1.1, z, { d: 1, j: 0 }); }
  B.beam(V(X, ROPE, z), V(X, ROPE + 60, z), .05, 0xffffff, { mat: 'glow', seg: 6, j: 0 });
  const lab = put(Z, sign(2.6, 1.3, ['...'], { px: 512, bg: '#1a2433', color: '#37e6ff', edge: '#37e6ff', double: true }), X + 1.2, 1.7, z + 2.4, -.35); B.cyl(.05, .05, 1.2, 0x39435a, X + 1.2, .55, z + 2.36);
  G.refreshRope = () => { const t = G.save.space; lab.set([{ t: 'ROPE TO SPACE', s: 1.3 }, { t: '1,000,000 FEET UP!', c: '#ffd23f' }, { t: 'Then slide all the way down', s: .8, c: '#fff' }, { t: t ? `Best time ${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}` : 'Finish it to win £' + PRIZE, s: .8, c: '#7dff8a' }]); }; G.refreshRope();
  const hud = sign(.7, .18, ['...'], { px: 384, alpha: true, bg: 'rgba(8,14,30,.85)', fog: false }); hud.visible = false; G.scene.add(hud); let last = '', sky = 0;
  G.updaters.push(dt => {
    const P = G.player, l = toLocal(Z, P.head, V()), d = Math.hypot(l.x - X, l.z - z), on = Z.visible && P.mode === 'free' && d < 1.6 && l.y > 1.3;
    if (Z.visible && P.mode === 'free' && !P.vr && d < 1 && P.keys.KeyW) { P.vel.y = 8; P.vel.x = (rope.x - P.head.x) * 4; P.vel.z = (rope.z - P.head.z) * 4; } // computer players walk into it
    const f = clamp((l.y - 1) / (ROPE - 2), 0, 1), want = Z.visible && d < 3 ? clamp((f - .12) / .8, 0, 1) : 0; if (Z.visible && (want || sky)) { sky += (want - sky) * (1 - Math.exp(-5 * dt)); if (sky < .004 && !want) sky = 0; G.sky(sky); }
    hud.visible = on; if (on) { const t = (Math.round(Math.pow(f, 1.6) * 1000) * 1000).toLocaleString('en-GB') + ' feet'; if (t !== last) { last = t; hud.set([{ t, c: '#ffe14a' }]); } const a = P.heading; hud.position.set(P.head.x - Math.sin(a) * 1.1, P.head.y + .34, P.head.z - Math.cos(a) * 1.1); hud.lookAt(P.head); }
    if (on && f >= 1) { sky = 0; hud.visible = false; G.space.enter(); }
  });
}
