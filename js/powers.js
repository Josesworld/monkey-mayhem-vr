// Outfit powers: the Super Ape's blaster and beam, robot jets, and balloons to pop.
import * as THREE from 'three';
import { G, V, M, H0, Builder, castRay, burst, groundY, rnd } from './core.js';

export function initPowers() {
  const P = G.player, S = G.scene, F = V(), O = V(), Q = V(), Z1 = V(0, 0, 1);
  // toy blaster, held in the right hand
  const gun = new THREE.Group(); S.add(gun); const b = new Builder(gun), n = { c: false, j: 0 };
  b.box(.05, .075, .24, 0xe02828, 0, .055, -.1, n); b.box(.036, .1, .05, 0x1d2b52, 0, -.015, -.01, { ...n, r: [.25, 0, 0] }); b.box(.025, .03, .16, 0xf6cf1f, 0, .105, -.1, n); b.cyl(.02, .026, .12, 0x1d2b52, 0, .06, -.27, { ...n, r: [Math.PI / 2, 0, 0], seg: 12 }); b.add(new THREE.TorusGeometry(.03, .01, 6, 14), 0x37e6ff, { p: [0, .06, -.33], mat: 'glow', j: 0 }); b.sph(.022, 0x37e6ff, 0, .06, 0, { mat: 'glow', j: 0 }); b.build();
  const rod = (c, r) => { const g = new THREE.CylinderGeometry(r, r, 1, 8, 1, true); g.rotateX(Math.PI / 2); g.translate(0, 0, .5); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .85, fog: false, depthWrite: false })); m.visible = false; m.frustumCulled = false; S.add(m); return m; };
  const bolt = rod(0xff5a3c, .018), beam = rod(0x37e6ff, .03), core = rod(0xffffff, .012); let boltT = 0, cool = 0, tick = 0, jet = 0;
  const lay = (m, a, d, L) => { m.position.copy(a); m.quaternion.setFromUnitVectors(Z1, d); m.scale.set(1, 1, L); m.visible = true; };

  // balloons to pop, on the island and over the city streets
  const bg = (() => { const g = new THREE.Group(), k = new Builder(g); k.sph(.45, 0xffffff, 0, 0, 0, { d: 2, smooth: true, j: 0, s: [1, 1.2, 1] }); k.add(new THREE.ConeGeometry(.08, .12, 8), 0xffffff, { p: [0, -.58, 0], j: 0 }); k.beam(V(0, -.62, 0), V(0, -1.7, 0), .008, 0xdddddd, { seg: 3, j: 0 }); k.build(); return g.children[0].geometry; })();
  const cols = [0xff4d6d, 0xffd23f, 0x35c9ff, 0x7dff8a, 0xff8a1e, 0xb57bff], bal = [], N = 16, im = new THREE.InstancedMesh(bg, M.lit, N), D = new THREE.Object3D(), C = new THREE.Color(); im.frustumCulled = false; S.add(im);
  for (let i = 0; i < N; i++) { const city = i >= 9, a = i * 2.4; bal.push({ city, x: city ? [18, -18, 0, 18, -18, 8, -30][i - 9] : Math.cos(a) * (10 + i * 2.2), z: city ? G.zones.city.position.z + [0, 10, 18, -30, -18, 10, 18][i - 9] : Math.sin(a) * (10 + i * 2.2), h: 3 + rnd(3), t: 0, p: V() }); im.setColorAt(i, C.set(cols[i % 6])); }

  // fire along a line; returns how far it went
  function shot(o, d, dmg, max = 60, pad = 0) {
    let L = castRay(o, d, max), hit = null; const test = (c, r, fn) => { Q.subVectors(c, o); const t = Q.dot(d); if (t < 0 || t > L + r + pad) return; if (Q.addScaledVector(d, -t).length() < r + pad) { L = Math.max(0, Math.min(L - .001, t - r * .5)); hit = fn; } };
    for (const [c, r] of G.fight.spots() || []) test(c, r + .04, () => G.fight.shot(dmg)); for (const [c, r] of G.haunt.spots() || []) test(c, r + .05, () => G.haunt.shot());
    for (const [c, r, fn] of G.cops?.spots() || []) test(c, r + .05, () => fn(dmg));
    if (G.mode !== 'dark') bal.forEach((q, i) => { if (q.t <= 0 && q.city === (G.world === 'city')) test(q.p, .6, () => { q.t = 14; G.audio.play('pop'); burst(q.p, 26, [cols[i % 6], 0xffffff], 3, .9); }); }); hit?.(); return L;
  }
  G.hitLine = shot;
  const muzzle = h => { F.set(0, 0, -1).applyQuaternion(h.q); O.set(0, .06, -.33).applyQuaternion(h.q).add(h.pos); };
  function fire(o, d, i) { const L = shot(o, d, 4); lay(bolt, o, d, L); boltT = .09; cool = .26; G.audio.play('zap'); P.buzz(i, .7, 50); burst(o.clone().addScaledVector(d, L), 6, [0xff5a3c, 0xffd23f], 1.4, .3); }
  G.shoot = () => { if (cool > 0) return; const d = V(0, 0, -1).applyQuaternion(P.headQ).applyAxisAngle(V(0, 1, 0), P.yaw); const h = P.hands[1]; muzzle(h); const o = O.clone(), far = P.head.clone().addScaledVector(d, Math.max(2, castRay(P.head, d, 60))); fire(o, far.sub(o).normalize(), 1); };

  G.updaters.push((dt, T) => {
    const hero = G.save.outfit === 'hero' && P.body.g.visible && P.mode !== 'slide' && P.mode !== 'car' && P.sz === 1, [l, r] = P.hands; gun.visible = hero && r.active && G.weapon() === 'blaster'; cool -= dt; boltT -= dt; if (boltT <= 0) bolt.visible = false; let beaming = false;
    if (gun.visible) { gun.position.copy(r.pos); gun.quaternion.copy(r.q); }
    if (hero && P.vr) {
      if (gun.visible && r.trig && !r.used && !r.aimB && cool <= 0) { muzzle(r); fire(O.clone(), F.clone(), 1); }
      if (l.active && l.trig && !l.used && !l.aimB) { beaming = true; F.set(0, 0, -1).applyQuaternion(l.q); O.copy(l.pos).addScaledVector(F, .1); tick -= dt; let L = beam.scale.z; if (tick <= 0) { tick = .12; L = shot(O, F, 1.6); G.audio.play('beam'); P.buzz(0, .3, 70); burst(O.clone().addScaledVector(F, L), 3, [0x37e6ff, 0xffffff], 1.3, .3); } else L = Math.min(L, castRay(O, F, 60)); lay(beam, O, F, L); lay(core, O, F, L); const w = 1 + Math.sin(T * 50) * .2; beam.scale.x = beam.scale.y = w; }
    }
    if (!beaming) { beam.visible = core.visible = false; tick = 0; }
    if (P.flying) { jet -= dt; if (jet <= 0) { jet = .14; G.audio.play('jet'); for (const h of P.hands) if (h.active && (h.trig || !P.vr)) { P.buzz(h.i, .25, 60); burst(h.pos, 3, [0xffa42e, 0xffe14a, 0x9fe4ff], .9, .35); } } }
    im.visible = G.mode !== 'dark'; bal.forEach((q, i) => { if (q.t > 0) q.t -= dt; const y = (q.city ? H0 : groundY(q.x, q.z)) + q.h; q.p.set(q.x + Math.sin(T * .5 + i) * .4, y + Math.sin(T * .8 + i * 2) * .25, q.z); D.position.copy(q.p); D.scale.setScalar(q.t > 0 ? 0 : 1); D.updateMatrix(); im.setMatrixAt(i, D.matrix); }); im.instanceMatrix.needsUpdate = true;
  });
}
