// A secret: a rock pile by the shore with a tunnel hidden on the sea side. It leads down to a cave, with a picture at the very end.
// The first bend of the tunnel is built twice, once in the rocks and once in the cave far away.
// Halfway along it you are moved from one to the other, and because they match you can't see it happen.
import * as THREE from 'three';
import { G, V, M, Builder, zone, toLocal, clamp, lerp, smooth, burst } from './core.js';

export const MOUND = { deg: 108, dist: 57 };
const FAR = V(1500, 40, 0);                  // where the cave is, compared with the rock pile
const PICTURE = 'img/picture.jpg', PW = 1.8, PH = 2.4; // the photo and its size in metres
// the floor of the tunnel (x, y, z) and how wide it is
const WAY = [[0, .08, -4.4, .95], [0, .08, -3, .9], [0, .08, -1.4, .9], [.5, .08, -.3, .95], [1.6, .08, 0, .95], [2.8, .06, .1, .95], [3.75, .06, .9, .95], [4, .05, 2, .95], [4, -.9, 3.8, .95], [2.9, -2.1, 5.6, 1], [.4, -3.5, 6.8, 1.05], [-2.8, -4.9, 6.2, 1.05], [-4.8, -6.3, 3.6, 1.1], [-5, -7.4, .6, 1.3], [-5, -8, -2.4, 2.6], [-5, -8.3, -6, 4.6], [-4.6, -8.5, -10, 4.8], [-3.8, -8.7, -13.6, 2.8], [-2.4, -9.1, -16.4, 1.15], [.2, -9.8, -18.4, 1.05], [3.4, -10.4, -18.2, 1.05], [6, -10.8, -16.4, 1.3], [8, -11, -14, 2.3], [9.6, -11, -11.6, 2.5], [10.7, -11, -10, 1.7]];

export function buildCave() {
  const Z = zone('mound', MOUND.deg, MOUND.dist), C = zone('cave', MOUND.deg, MOUND.dist); C.position.add(FAR); C.updateMatrixWorld(true); C.inv.copy(C.matrixWorld).invert();
  const curve = new THREE.CatmullRomCurve3(WAY.map(w => V(w[0], w[1], w[2])), false, 'centripetal'), n = WAY.length - 1, width = t => { const k = clamp(t * n, 0, n - .001), i = Math.floor(k); return lerp(WAY[i][3], WAY[i + 1][3], smooth(0, 1, k - i)); };
  const lump = (a, b) => Math.sin(a * 5.1 + b * 2.3) * .5 + Math.sin(a * 2.7 - b * 3.9 + 1) * .5; // the same lumps in both copies
  const tube = (B, t1, cap) => {
    const S = Math.round(t1 * n * 5), K = 16, P = [], col = [], c = new THREE.Color(), rings = []; for (let i = 0; i <= S; i++) {
      const t = i / (n * 5), p = curve.getPoint(t), d = curve.getTangent(t), L = Math.hypot(d.x, d.z) || 1, r = width(t), sx = -d.z / L, sz = d.x / L, ring = [], end = cap && i === S; for (let j = 0; j < K; j++) { const a = j / K * Math.PI * 2, w = r * (1 + lump(t * 60, a) * .13) * (end ? .02 : 1), y = Math.max(end ? .8 : 0, r * .82 + Math.sin(a) * w) + (Math.sin(a) < -.6 ? lump(t * 90, a * 3) * .03 : 0); ring.push(V(p.x + sx * Math.cos(a) * w, p.y + y, p.z + sz * Math.cos(a) * w)); } rings.push(ring);
    }
    const tri = (a, b, d, k, j) => { for (const q of [a, b, d]) P.push(q.x, q.y, q.z); const t = k / (n * 5) * n; c.set(0x8d8373).lerp(new THREE.Color(0x4a4452), smooth(2, 7, t)).lerp(new THREE.Color(0x51456e), smooth(12, 15, t)).lerp(new THREE.Color(0x6b5236), smooth(18.5, 22, t)).multiplyScalar(.9 + (Math.sin(k * 12.9 + j * 78.2) * 43758.5 % 1) * .12); for (let i = 0; i < 3; i++) col.push(c.r, c.g, c.b); };
    for (let i = 0; i < S; i++) for (let j = 0; j < K; j++) { const q = (j + 1) % K, a = rings[i][j], b = rings[i][q], d = rings[i + 1][j], e = rings[i + 1][q]; tri(a, d, b, i, j); tri(b, d, e, i, j + .5); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); B.raw(g, 'lit2'); B.collide(g);
  };
  // leaves hanging over the way in: you push straight through them
  const vines = B => { for (let i = 0; i < 26; i++) { const x = -1.05 + (i % 13) * .175, L = 1.15 + (i * 7 % 5) * .14, z = -4.45 - (i > 12 ? .16 : 0), g = new THREE.ConeGeometry(.15, L, 4); g.rotateX(Math.PI); g.scale(1, 1, .3); B.add(g, [0x3c8a35, 0x47a03b, 0x357a2e][i % 3], { p: [x + (i > 12 ? .08 : 0), 1.85 - L / 2, z], r: [0, i, 0], j: .2 }); } };

  // ---------- the rock pile on the island ----------
  const A = new Builder(Z); tube(A, 7 / n, true); vines(A);
  const path = []; for (let t = 0; t <= 7; t += .15) { const p = curve.getPoint(t / n); path.push(V(p.x, .85, p.z)); } let s = 5; const R = (a, b) => { s = s * 16807 % 2147483647; return a + s / 2147483647 * (b - a); }, away = q => path.reduce((m, p) => Math.min(m, p.distanceTo(q)), 99);
  const rocks = []; for (let i = 0; i < 6000 && rocks.length < 74; i++) { const r = R(.6, 1.25), q = V(R(-3.4, 6.6), R(.1, 2.9), R(-5.2, 4.4)), d = away(q), gap = d - r * 1.12; if (gap < 1.06 || gap > 1.42 || (q.z < -4.3 && Math.abs(q.x) < 1.5 + r)) continue; if (rocks.some(o => o.q.distanceTo(q) < (o.r + r) * .42)) continue; rocks.push({ q, r }); A.sph(r, [0x8d8f94, 0x7f8287, 0x999a96][i % 3], q.x, q.y, q.z, { c: true, d: 1, j: .16, s: [1.08, .95, 1.08] }); if (i % 3 === 0 && q.y > 1.5) A.sph(r * .75, 0x5aa646, q.x, q.y + r * .42, q.z, { d: 1, j: .2, s: [1.1, .6, 1.1] }); }
  for (const [x, z, r] of [[-1.9, -5.3, .75], [1.95, -5.5, .8], [-.95, -6.3, .5], [1.1, -6.5, .55], [-3.4, -3.2, .8], [5.4, -2.6, .9], [-2.6, 2.4, .8], [2.2, 4.3, .7]]) for (let k = 0; k < 4; k++) A.sph(r * (.75 + k * .1), [0x3c8a35, 0x47a03b, 0x4a9e3a][k % 3], x + Math.cos(k * 1.9) * r * .55, .25 + r * .35 + k * .08, z + Math.sin(k * 1.9) * r * .55, { d: 1, j: .22 }); // bushes hide it
  A.build();

  // ---------- the cave ----------
  const B = new Builder(C); tube(B, 1, true); vines(B); B.box(6, 4, .1, 0xcdeeff, 0, 1.6, -5.6, { mat: 'glow', c: false, j: 0 }); B.box(5, .1, 1.4, 0xf0d79a, 0, 0, -5, { c: true }); // looking back you still see daylight
  const at = (t, side, up) => { const p = curve.getPoint(t / n), d = curve.getTangent(t / n), L = Math.hypot(d.x, d.z) || 1, r = width(t / n); return V(p.x - d.z / L * side * r, p.y + up, p.z + d.x / L * side * r); };
  const crystal = (p, h, c, lean = 0) => { for (let k = 0; k < 4; k++) { const q = h * [1, .65, .5, .38][k], a = k * 2.2 + p.x; B.add(new THREE.ConeGeometry(q * .17, q, 5), c, { p: [p.x + Math.cos(a) * h * .17 * (k ? 1 : 0), p.y + q * .42, p.z + Math.sin(a) * h * .17 * (k ? 1 : 0)], r: [Math.sin(a) * .35 + lean, 0, -Math.cos(a) * .35 * (k ? 1 : 0)], mat: 'glow', j: .35 }); } }, shroom = (p, h, c) => { B.cyl(h * .1, h * .14, h, 0xe9e0cc, p.x, p.y + h / 2, p.z, { c: false }); B.sph(h * .42, c, p.x, p.y + h, p.z, { mat: 'glow', d: 1, s: [1, .55, 1], j: .1 }); };
  const cc = [0x5ff0ff, 0xb57bff, 0x7dff8a, 0xff7ad0]; for (let i = 0; i < 24; i++) { const t = 8 + i * .55, sd = i % 2 ? .78 : -.78; if (t > 20.6) break; (i % 3 ? shroom(at(t, sd, .02), .22 + (i % 4) * .06, cc[i % 4]) : crystal(at(t, sd, 0), .5 + (i % 5) * .1, cc[(i >> 1) % 4])); }
  for (let i = 0; i < 16; i++) { const t = 14 + (i % 8) * .42, sd = (i % 2 ? 1 : -1) * (.45 + (i % 3) * .14), p = at(t, sd, 0); if (i % 3 === 0) crystal(p, 1.1 + (i % 4) * .35, cc[i % 4]); else B.add(new THREE.ConeGeometry(.28 + (i % 3) * .1, 1 + (i % 4) * .35, 6), 0x6a5c88, { p: [p.x, p.y + .45, p.z], c: true }); const q = at(t + .2, sd * .7, width(t / n) * 1.5), h = 1.2 + (i % 4) * .4; B.add(new THREE.ConeGeometry(.3, h, 6), 0x5d5078, { p: [q.x, q.y - .1, q.z], r: [Math.PI, 0, 0] }); }
  { const p = at(15.6, .42, .035); B.cyl(1.5, 1.5, .03, 0x2ab8e8, p.x, p.y, p.z, { mat: 'glow', c: false, seg: 20, j: .12 }); for (let k = 0; k < 11; k++) B.sph(.24 + (k % 3) * .07, 0x6a5c88, p.x + Math.cos(k * .571) * 1.55, p.y + .02, p.z + Math.sin(k * .571) * 1.55, { d: 1 }); }
  // the picture, in a wooden frame with a lantern each side. It turns to look at whoever comes in
  const e = V(10.1, -11, -10.9), back = V(8, -11, -14).sub(e).setY(0).normalize(), face = Math.atan2(back.x, back.z), pic = new THREE.Group(); pic.position.set(e.x, e.y + .22, e.z); pic.rotation.y = face; C.add(pic);
  { const f = new Builder(pic), w = PW / 2 + .09, h = PH + .18; for (const s of [-1, 1]) { f.box(.18, h + .18, .12, 0x8a5a34, s * w, h / 2, 0, { c: false }); f.cyl(.03, .04, 1.3, 0x4a2f22, s * (w + .42), .45, .1, { c: false }); f.box(.2, .28, .2, 0xffc861, s * (w + .42), 1.2, .1, { c: false, mat: 'glow', j: 0 }); f.box(.26, .05, .26, 0x4a2f22, s * (w + .42), 1.37, .1, { c: false }); } for (const y of [0, h]) f.box(PW + .36, .18, .12, 0x9c6b3f, 0, y, 0, { c: false }); f.box(PW + .1, PH + .1, .05, 0x2b1a10, 0, h / 2, -.03, { c: false }); f.build(); }
  const photo = new THREE.Mesh(new THREE.PlaneGeometry(PW, PH), new THREE.MeshBasicMaterial({ color: 0x2b1a10, fog: false })); photo.position.set(0, PH / 2 + .09, .02); pic.add(photo); B.build(); let asked = false, seen = false;
  const load = () => { asked = true; new THREE.TextureLoader().load(PICTURE, t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; photo.material.map = t; photo.material.color.set(0xffffff); photo.material.needsUpdate = true; }, undefined, () => { asked = false; }); };

  // ---------- slipping from one to the other ----------
  const L = V(), W = V(), shift = k => { const P = G.player; P.rig.position.addScaledVector(FAR, k); P.sync(); for (const h of P.hands) for (const v of [h.pos, h.target, h.last]) v.addScaledVector(FAR, k); G.world = k > 0 ? 'cave' : 'island'; G.setMode('day'); if (k < 0) seen = false; };
  G.updaters.push(dt => {
    const P = G.player; if (P.mode !== 'free' || P.sz !== 1) return; if (G.world === 'island' && Z.visible) { toLocal(Z, P.head, L); if (!asked && L.length() < 14) load(); if (L.x > 1.75 && L.x < 4.8 && L.z > -1 && L.z < 3.4 && L.y > -.2 && L.y < 1.65) shift(1); }
    else if (G.world === 'cave') {
      toLocal(C, P.head, L); if (L.y > -.5 && L.x < 1.35 && L.z < 1.2) return shift(-1); if (L.y < -20) return G.home();
      const d = Math.hypot(L.x - e.x, L.z - e.z), want = Math.atan2(L.x - e.x, L.z - e.z); let a = want - face; a = clamp(Math.atan2(Math.sin(a), Math.cos(a)), -.6, .6); pic.rotation.y = lerp(pic.rotation.y, face + (d > .8 && L.y < -9 ? a : 0), 1 - Math.exp(-3 * dt));
      if (!seen && d < 4.6 && L.y < -9) { seen = true; G.audio.play('magic'); burst(W.set(0, 1.4, .3).applyMatrix4(pic.matrixWorld), 40, [0xffd23f, 0xffffff, 0xff9f43], 1.8, 1.4); }
    }
  });
  G.cave = { way: curve, n, C, Z };
}
