// The island itself: land, sea, sky, trees, paths and the welcome signs.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { G, V, H0, M, Builder, rnd, smooth, lerp, clamp, setGround, groundY, sign, put, paint } from './core.js';
import { waters } from './player.js';
import { frozen, wearOf } from './monkey.js';
import { machine } from './city.js';
import { HUT } from './weapons.js';
import { MOUND } from './cave.js';
import { PAD } from './rocket.js';

export const PLACES = [['arena', 0, 38, 15, 28.5], ['shop', 72, 42, 25, 27], ['haunted', 144, 40, 16, 27], ['water', 216, 41, 19, 22], ['funfair', 288, 40, 18, 23]] // name, compass angle, distance, clear radius, path length;
const pos = PLACES.map(([n, a, d, r, e]) => { const t = a * Math.PI / 180; return { n, x: Math.sin(t) * d, z: -Math.cos(t) * d, r, e, ux: Math.sin(t), uz: -Math.cos(t), d }; });
const SZ = 208, N = 112, CS = SZ / N, hs = new Float32Array((N + 1) * (N + 1));
const pathD = (x, z) => { let m = 99; for (const p of pos) { const t = clamp(x * p.ux + z * p.uz, 0, p.e); m = Math.min(m, Math.hypot(x - p.ux * t, z - p.uz * t)); } return m; };
const HA = HUT.deg * Math.PI / 180, hutD = (x, z) => Math.hypot(x - Math.sin(HA) * HUT.dist, z + Math.cos(HA) * HUT.dist), nowhere = new Builder(new THREE.Group()), MA = MOUND.deg * Math.PI / 180, padD = (x, z) => Math.hypot(x - Math.sin(PAD.deg * Math.PI / 180) * PAD.dist, z + Math.cos(PAD.deg * Math.PI / 180) * PAD.dist), rockD = (x, z) => Math.hypot(x - Math.sin(MA) * MOUND.dist, z + Math.cos(MA) * MOUND.dist);
function shape(x, z) {
  const r = Math.hypot(x, z); let open = smooth(8, 14, r) * smooth(2.4, 6, pathD(x, z)); for (const p of pos) open *= smooth(p.r + 2, p.r + 7, Math.hypot(x - p.x, z - p.z)); open *= smooth(7.5, 11, hutD(x, z)) * smooth(7.5, 12, rockD(x, z)) * smooth(11, 16, padD(x, z));
  const hill = 2.2 + 1.6 * Math.sin(x * .13 + 1) * Math.cos(z * .11) + .8 * Math.sin(x * .31 + z * .27);
  const edge = 64 + 4 * Math.sin(Math.atan2(z, x) * 5) + 2 * Math.sin(Math.atan2(z, x) * 9 + 1); return lerp(H0 + hill * open * .9, -4.5, smooth(edge, edge + 24, r));
}
export function buildIsland() {
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) hs[j * (N + 1) + i] = shape(-SZ / 2 + i * CS, -SZ / 2 + j * CS);
  setGround((x, z) => { if (x > 700) return -80; if (x < -700) return G.planetGround(x, z); if (z < -700) return H0; const u = clamp((x + SZ / 2) / CS, 0, N - .001), v = clamp((z + SZ / 2) / CS, 0, N - .001), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * (N + 1) + i; return lerp(lerp(hs[k], hs[k + 1], a), lerp(hs[k + N + 1], hs[k + N + 2], a), b); });
  const S = G.scene, world = new THREE.Group(); S.add(world); G.outdoors = world;
  // land
  const g = new THREE.PlaneGeometry(SZ, SZ, N, N); g.rotateX(-Math.PI / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, hs[i]);
  let t = g.toNonIndexed(); t.deleteAttribute('uv'); t.computeVertexNormals(); const q = t.attributes.position, col = new Float32Array(q.count * 3), c = new THREE.Color();
  const keep = []; // drop deep triangles nobody can see
  for (let i = 0; i < q.count; i += 3) {
    const x = (q.getX(i) + q.getX(i + 1) + q.getX(i + 2)) / 3, z = (q.getZ(i) + q.getZ(i + 1) + q.getZ(i + 2)) / 3, y = (q.getY(i) + q.getY(i + 1) + q.getY(i + 2)) / 3, r = Math.hypot(x, z);
    const pl = r < 7.5 || pathD(x, z) < 1.7; if (y < .75) c.set(0xf0d79a); else if (pl && y < H0 + .5) c.set(0xdcb878); else c.set(y > 3.4 ? 0x4f9a3a : 0x63b346); c.multiplyScalar(.93 + rnd() * .14); if (y < -.2) c.multiplyScalar(clamp(1 + y * .15, .45, 1));
    if (y > -4.4) keep.push(i); for (let j = 0; j < 3; j++) c.toArray(col, (i + j) * 3);
  }
  const P = new Float32Array(keep.length * 9), NN = new Float32Array(keep.length * 9), CC = new Float32Array(keep.length * 9); keep.forEach((i, k) => { P.set(q.array.subarray(i * 3, i * 3 + 9), k * 9); NN.set(t.attributes.normal.array.subarray(i * 3, i * 3 + 9), k * 9); CC.set(col.subarray(i * 3, i * 3 + 9), k * 9); });
  const land = new THREE.BufferGeometry(); land.setAttribute('position', new THREE.BufferAttribute(P, 3)); land.setAttribute('normal', new THREE.BufferAttribute(NN, 3)); land.setAttribute('color', new THREE.BufferAttribute(CC, 3)); world.add(new THREE.Mesh(land, M.lit));
  // sea
  const cv = document.createElement('canvas'); cv.width = cv.height = 256; const x = cv.getContext('2d'); x.fillStyle = '#1f9fd0'; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 90; i++) { x.strokeStyle = i % 3 ? 'rgba(255,255,255,.10)' : 'rgba(10,80,140,.16)'; x.lineWidth = 2 + rnd(3); x.beginPath(); const a = rnd(256), b = rnd(256), w = 14 + rnd(30); for (const [ox, oy] of [[0, 0], [256, 0], [-256, 0], [0, 256], [0, -256]]) { x.moveTo(a + ox - w, b + oy); x.quadraticCurveTo(a + ox, b + oy - 8, a + ox + w, b + oy); } x.stroke(); }
  const wt = G.waterTex = new THREE.CanvasTexture(cv); wt.wrapS = wt.wrapT = THREE.RepeatWrapping; wt.colorSpace = THREE.SRGBColorSpace; const st = wt.clone(); st.repeat.set(70, 70); st.anisotropy = 4;
  const sea = new THREE.Mesh(new THREE.CircleGeometry(480, 48), new THREE.MeshLambertMaterial({ map: st, transparent: true, opacity: .88 })); sea.rotation.x = -Math.PI / 2; world.add(sea);
  G.updaters.push((dt, T) => { st.offset.set(T * .012, Math.sin(T * .2) * .06); sea.position.y = Math.sin(T * .6) * .05; });
  waters.push({ y: 0, has: (x, z) => groundY(x, z) < -.1 });
  // sky, sun and clouds
  const sg = new THREE.SphereGeometry(600, 24, 14), sp = sg.attributes.position, sc = new Float32Array(sp.count * 3), a = new THREE.Color(0x2f8fe8), b = new THREE.Color(0xcdeeff); for (let i = 0; i < sp.count; i++) { c.copy(b).lerp(a, clamp(sp.getY(i) / 420, 0, 1) ** .7); c.toArray(sc, i * 3); } sg.setAttribute('color', new THREE.BufferAttribute(sc, 3));
  const heaven = G.heaven = new THREE.Group(); S.add(heaven); heaven.add(new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false }))); const cl = []; const add = (geo, cc, x, y, z, s) => { const k = paint(geo, cc); k.scale(...s); k.translate(x, y, z); cl.push(k); };
  add(new THREE.IcosahedronGeometry(26, 2), 0xfff3b0, 260, 330, 190, [1, 1, 1]); for (let i = 0; i < 16; i++) { const an = rnd(6.28), d = 260 + rnd(160), y = 90 + rnd(110); for (let k = 0; k < 4; k++) add(new THREE.IcosahedronGeometry(12 + rnd(12), 1), 0xffffff, Math.cos(an) * d + rnd(-26, 26), y + rnd(-4, 4), Math.sin(an) * d + rnd(-26, 26), [1.4, .6, 1.2]); }
  heaven.add(new THREE.Mesh(mergeGeometries(cl), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false })));

  // greenery, split in quarters so the headset can skip what is behind you
  const quarter = [0, 1, 2, 3].map(() => new Builder(world)), shade = [];
  const free = (x, z, m) => { if (Math.hypot(x, z) < 10 || pathD(x, z) < 4.6) return false; return pos.every(p => Math.hypot(x - p.x, z - p.z) > p.r + m); }; const qd = (x, z) => hutD(x, z) < 8.5 || rockD(x, z) < 7.5 || padD(x, z) < 11.5 ? nowhere /* keep these plots clear */ : quarter[(x > 0 ? 1 : 0) + (z > 0 ? 2 : 0)];
  const palm = (x, z, h) => { const B = qd(x, z), y = groundY(x, z) - .2, la = rnd(6.28), ln = rnd(.05, .22) * h; let pr = V(x, y, z); for (let k = 1; k <= 4; k++) { const f = k / 4, n = V(x + Math.cos(la) * ln * f * f, y + h * f, z + Math.sin(la) * ln * f * f); B.beam(pr, n, .2 - k * .02, 0x9a7346, { c: true, seg: 7 }); pr = n; } for (let k = 0; k < 8; k++) { const an = k / 8 * 6.28 + rnd(.3); const f = new THREE.ConeGeometry(.42, 2.6, 4); f.scale(1, 1, .16); f.translate(0, 1.3, 0); f.rotateX(1.75 + rnd(.3)); f.rotateY(an); B.add(f, 0x3f9b34, { p: pr.toArray(), j: .2 }); } for (let k = 0; k < 3; k++) B.sph(.15, 0x5f3b1e, pr.x + Math.cos(k * 2.1) * .22, pr.y - .18, pr.z + Math.sin(k * 2.1) * .22, { d: 0 }); shade.push([x, z, 1.7]); };
  const tree = (x, z, h, s) => { const B = qd(x, z), y = groundY(x, z) - .3; B.cyl(.32 * s, .55 * s, h, 0x6d4a2c, x, y + h / 2, z, { seg: 8 }); for (let k = 0; k < 3; k++) { const an = k * 2.1 + rnd(.6), hh = h * (.5 + k * .13); B.beam(V(x, y + hh, z), V(x + Math.cos(an) * 1.7 * s, y + hh + .8, z + Math.sin(an) * 1.7 * s), .12 * s, 0x6d4a2c, { c: true }); B.sph(1 * s, 0x3c8a35, x + Math.cos(an) * 1.9 * s, y + hh + 1.1, z + Math.sin(an) * 1.9 * s, { c: true, s: [1, .6, 1], j: .2 }); } B.sph(2.1 * s, 0x47a03b, x, y + h + .5, z, { c: true, s: [1, .62, 1], j: .2 }); shade.push([x, z, 2.6 * s]); };
  let n = 0; for (let i = 0; i < 900 && n < 34; i++) { const an = rnd(6.28), r = 57 + rnd(12), x = Math.cos(an) * r, z = Math.sin(an) * r; if (free(x, z, 2) && groundY(x, z) > .2 && !shade.some(s => Math.hypot(s[0] - x, s[1] - z) < 4)) { palm(x, z, 4.5 + rnd(3)); n++; } }
  n = 0; for (let i = 0; i < 1500 && n < 26; i++) { const an = rnd(6.28), r = 11 + rnd(46), x = Math.cos(an) * r, z = Math.sin(an) * r; if (free(x, z, 3) && !shade.some(s => Math.hypot(s[0] - x, s[1] - z) < 5)) { tree(x, z, 4 + rnd(4), .8 + rnd(.5)); n++; } }
  n = 0; for (let i = 0; i < 1500 && n < 90; i++) { const an = rnd(6.28), r = 9 + rnd(56), x = Math.cos(an) * r, z = Math.sin(an) * r; if (!free(x, z, .5)) continue; n++; const B = qd(x, z), y = groundY(x, z); if (n % 4 === 0) B.sph(.4 + rnd(.8), 0x8d8f94, x, y + .1, z, { c: true, d: 0, s: [1, .8, 1.1] }); else if (n % 4 === 1) B.sph(.35 + rnd(.3), 0x4a9e3a, x, y + .15, z, { d: 0, j: .25 }); else for (let k = 0; k < 5; k++) B.add(new THREE.ConeGeometry(.05, .4, 3), [0xff5c8a, 0xffd23f, 0x6ecb4a, 0xffffff, 0x6ecb4a][k], { p: [x + rnd(-.4, .4), y + .15, z + rnd(-.4, .4)] }); }
  quarter.forEach(b => b.build());
  const sh = shade.filter(s => hutD(s[0], s[1]) >= 8.5 && rockD(s[0], s[1]) >= 7.5 && padD(s[0], s[1]) >= 11.5).map(([x, z, r]) => { const k = new THREE.CircleGeometry(r, 12); k.rotateX(-Math.PI / 2); const pp = k.attributes.position; for (let i = 0; i < pp.count; i++) pp.setXYZ(i, pp.getX(i) + x, groundY(pp.getX(i) + x, pp.getZ(i) + z) + .05, pp.getZ(i) + z); return k; }); const shm = new THREE.Mesh(mergeGeometries(sh), new THREE.MeshBasicMaterial({ color: 0x0c2a10, transparent: true, opacity: .25, depthWrite: false })); world.add(shm);

  // the middle: golden monkey statue, signposts and instructions
  const C = new Builder(world), y = H0; const sx = 0, sz = 4.6;
  C.cyl(1.5, 1.7, .3, 0xb9b2a4, sx, y + .15, sz, { seg: 16 }); C.cyl(.8, 1, .9, 0xcfc8b8, sx, y + .75, sz, { seg: 12 }); C.build(); const st2 = new THREE.Mesh(frozen(0xf0b323, wearOf('king'), true, 1.9), M.metal); st2.position.set(sx, y + 1.15, sz); world.add(st2); // statue faces north, the way you start
  const help = sign(2.9, 1.9, [{ t: 'HOW TO MOVE', s: 1.3, c: '#ffd23f' }, 'You have no legs! Use your ARMS:', 'Push off the ground to run', 'Push down hard with both hands to JUMP', 'Hold GRIP to climb trees and walls', 'Right stick: turn', 'Robot suit: hold TRIGGER to fly', 'Poke buttons, or point + TRIGGER', { t: 'Hold B or Y: back to here', c: '#9fe4ff' }], { px: 768, edge: '#ffd23f' });
  put(world, help, -3.1, y + 1.45, -4.1, .55); const F = new Builder(world); for (const s of [-1, 1]) F.cyl(.07, .07, 2.5, 0x6d4a2c, -3.1 + s * 1.5 * Math.cos(.55), y + 1.2, -4.14 - s * 1.5 * Math.sin(.55)); 
  const goal = sign(2.9, 1.9, [{ t: 'MONKEY MAYHEM', s: 1.4, c: '#ffd23f' }, 'You start with £50', { t: 'WIN A FIGHT = £100', s: 1.2, c: '#7dff8a' }, 'Shop: colours, outfits, robot suits', 'Weapon Hut: from £5', 'Ferris wheel £1', 'Waterpark £5', 'Haunted house £5', { t: 'Rocket in the jungle: FREE', c: '#9fe4ff' }, { t: 'City teleporter: FREE', c: '#9fe4ff' }], { px: 768, edge: '#ff5c8a' }); put(world, goal, 3.1, y + 1.45, -4.1, -.55); for (const s of [-1, 1]) F.cyl(.07, .07, 2.5, 0x6d4a2c, 3.1 + s * 1.5 * Math.cos(.55), y + 1.2, -4.14 + s * 1.5 * Math.sin(.55));
  const lab = { arena: ['FIGHT ARENA', '#c0392b'], shop: ['MEGA MART', '#1d6fd1'], haunted: ['HAUNTED HOUSE', '#4a2a6a'], water: ['WATERPARK', '#0c93a8'], funfair: ['FUNFAIR', '#d1408a'] };
  for (const p of pos) { const [tx, bg] = lab[p.n], s = sign(2, .5, [tx], { px: 384, bg, color: '#fff', double: true }); const R = 6.4, ox = p.ux * R - p.uz * 1.7, oz = p.uz * R + p.ux * 1.7; put(world, s, ox, y + 1.35, oz, Math.atan2(-p.ux, -p.uz)); F.cyl(.06, .06, 1.2, 0x6d4a2c, ox, y + .55, oz); }
  { const ux = Math.sin(HA), uz = -Math.cos(HA), R = 7.6, x = ux * R - uz * 1.2, z = uz * R + ux * 1.2; put(world, sign(2, .5, ['WEAPON HUT'], { px: 384, bg: '#7d2418', color: '#ffd23f', double: true }), x, y + 1.35, z, Math.atan2(-ux, -uz)); F.cyl(.06, .06, 1.2, 0x6d4a2c, x, y + .55, z); }
  { const t = PAD.deg * Math.PI / 180, ux = Math.sin(t), uz = -Math.cos(t), R = 7.6, x = ux * R - uz * 1.2, z = uz * R + ux * 1.2; put(world, sign(2, .5, ['ROCKET'], { px: 384, bg: '#1a2433', color: '#ffd23f', double: true }), x, y + 1.35, z, Math.atan2(-ux, -uz)); F.cyl(.06, .06, 1.2, 0x6d4a2c, x, y + .55, z); }
  F.build();
  machine(C, world, 5.9, H0, 1.9, -1.88, 'TO THE CITY', () => G.travel('city')); C.build();
  // bunting-free but cheerful: tiki torches round the plaza
  const Tn = new Builder(world); for (let i = 0; i < 10; i++) { const an = i / 10 * 6.283 + .31, x = Math.cos(an) * 8.4, z = Math.sin(an) * 8.4; if (pathD(x, z) < 1.6) continue; Tn.cyl(.05, .06, 1.6, 0x8a5a2e, x, y + .8, z); Tn.add(new THREE.ConeGeometry(.13, .4, 6), 0xffa42e, { p: [x, y + 1.75, z], mat: 'glow' }); } Tn.build();
}
