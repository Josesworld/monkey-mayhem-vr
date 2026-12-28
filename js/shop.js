// The Mega Mart: paint your fur, buy outfits and robot suits, and admire yourself in the mirror.
import * as THREE from 'three';
import { G, V, M, Builder, zone, sign, put, button, toLocal, burst } from './core.js';
import { COLORS, COLOR_PRICE, OUTFITS, ROBOTS, Monkey, frozen, furOf, wearOf } from './monkey.js';
import { WEAPONS, weaponTip } from './weapons.js';

export const tip = w => w.robot ? `\nHold a TRIGGER to fly. In the arena it fires your ${WEAPONS[w.weapon].name}` : w.id === 'hero' ? '\nRIGHT trigger: blaster. LEFT trigger: beam' : w.weapon ? `\n${WEAPONS[w.weapon].name}: ${weaponTip(WEAPONS[w.weapon])}` : '';
export function buildShop() {
  const Z = zone('shop', 72, 42), B = new Builder(Z), W = 20, D = 14, H = 13, I = new THREE.Group(); Z.add(I); Z.inside = I; const wall = 0xf3e7d0;
  // the giant building
  B.box(2 * W, .2, 2 * D, 0xe9e4da, 0, 0, 0, { j: .02 }); for (let i = -4; i <= 4; i++) for (let j = -3; j <= 3; j++) if ((i + j) % 2 === 0) B.box(4.2, .02, 3.9, 0xbfd9ee, i * 4.3, .11, j * 3.95, { c: false, j: .02 });
  B.box(.6, H, 2 * D, wall, -W, H / 2, 0); B.box(2 * W, H, .6, wall, 0, H / 2, -D); B.box(2 * W + .6, .6, 2 * D + .6, 0xd9463b, 0, H, 0);
  B.box(.6, H, D - 2.6, wall, W, H / 2, -(D + 2.6) / 2); B.box(.6, H, D - 2.6, wall, W, H / 2, (D + 2.6) / 2); B.box(.6, H - 3.2, 5.2, wall, W, (H + 3.2) / 2, 0);
  for (const s of [-1, 1]) { B.box(W - 5, H, .6, wall, s * (W + 5) / 2, H / 2, D); B.box(.9, 7.4, .9, 0xd9463b, s * 5, 3.7, D + .2); } B.box(10, H - 7, .6, wall, 0, (H + 7) / 2, D);
  for (let i = -5; i <= 5; i++) B.box(3.4, .25, 2, i % 2 ? 0xffffff : 0xd9463b, i * 3.45, 7.5, D + 1.1, { c: false, r: [.35, 0, 0] });
  put(Z, sign(16, 3.4, ['MONKEY MEGA MART'], { px: 1024, bg: '#d9463b', color: '#ffe14a' }), 0, 10.4, D + .4);
  // giant banana on the roof
  const cur = new THREE.QuadraticBezierCurve3(V(-6, 3.4, 0), V(0, -2.4, 0), V(6, 3.4, 0)), tube = new THREE.TubeGeometry(cur, 14, 1.1, 8); B.add(tube, 0xf6cf1f, { p: [0, H + 1.3, 6], c: true }); B.cyl(.3, .5, 1.1, 0x5b4a1c, -6.4, H + 5, 6, { r: [0, 0, .7] }); B.cyl(.5, .3, .8, 0x5b4a1c, 6.3, H + 5, 6, { r: [0, 0, -.7] });
  // upstairs for the robots, with a big ramp
  B.box(2 * W - .6, .4, 6, 0xc9d3de, 0, 4, -11); B.box(5, .3, Math.hypot(10, 4.1), 0x9fb2c4, 0, 2.05, -3, { r: [Math.atan2(4.1, 10), 0, 0] }); for (const s of [-1, 1]) { B.box((2 * W - 5.6) / 2 - .3, .8, .15, 0xffc933, s * (W + 2.6) / 2, 4.6, -8.05); for (const x of [5, 10, 15]) B.cyl(.22, .22, 3.8, 0x9fb2c4, s * x, 1.9, -8.6); }
  put(I, sign(9, 1.5, ['ROBOT SUITS'], { px: 640, bg: '#1a2433', color: '#37e6ff' }), 0, 9.3, -13.65); put(I, sign(7, 1.1, ['PAINT YOUR FUR'], { px: 512, bg: '#2fa336', color: '#fff' }), -19.6, 6, 0, Math.PI / 2); for (const s of [-1, 1]) put(I, sign(4.4, .9, ['OUTFITS'], { px: 384, bg: '#7d34c9', color: '#fff', double: true }), s * 8.4, 5.6, 4.6);
  for (let i = 0; i < 6; i++) { const x = (i % 3 - 1) * 12, z = i < 3 ? 6 : -4; B.cyl(.04, .04, 3, 0x333333, x, H - 1.6, z, { c: false }); B.sph(.7, 0xfff3c0, x, H - 3.4, z, { mat: 'glow', d: 2, s: [1, .6, 1], j: 0 }); }
  // giant shelves of jungle groceries by the front wall
  for (const s of [-1, 1]) { for (let k = 0; k < 4; k++) B.box(9, .18, 1.5, 0xb27c4a, s * 13.6, .9 + k * 1.7, 12.6); for (const x of [9.2, 18]) B.box(.2, 6.6, 1.5, 0x8a5a34, s * x, 3.3, 12.6); for (let k = 0; k < 4; k++) for (let i = 0; i < 8; i++) { const x = s * (10 + i * 1.03), y = 1.02 + k * 1.7; if (k === 0) B.sph(.4, [0xff7a1e, 0xe5322d, 0x7ac943][i % 3], x, y + .36, 12.6, { j: .05 }); else if (k === 1) B.cyl(.3, .3, .9, [0x2262e0, 0xd42a24, 0xf6cf1f, 0x14b8a8][i % 4], x, y + .45, 12.6, { c: false }); else if (k === 2) B.box(.7, 1.1, .5, [0xf56bb4, 0xf6cf1f, 0x5ad1ff][i % 3], x, y + .55, 12.6, { c: false }); else B.sph(.4, 0x6b4423, x, y + .38, 12.6, { j: .2 }); } }

  // ---- things to buy ----
  const all = [], BI = new Builder(I); const refresh = () => { for (const a of all) a.draw(); };
  const item = (x, z, y, ry, info) => { // info: id, kind, name, price
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; I.add(g); g.updateWorldMatrix(true, false); g.inv = g.matrixWorld.clone().invert(); const b = new Builder(g), lab = put(g, sign(1.5, .62, ['...'], { px: 384 }), 0, info.sy || 1.55, info.sz ?? -.05); if (!info.noPole) b.cyl(.03, .03, 1.3, 0x444444, 0, .65, -.1, { c: false });
    const buy = () => {
      const s = G.save, own = s.owned.includes(info.id), slot = info.kind === 'color' ? 'color' : 'outfit'; const pos = V(0, 1.4, -1).applyMatrix4(g.matrixWorld);
      if (own) { if (s[slot] === info.id && slot === 'outfit') { s.outfit = null; G.toast(`Took off: ${info.name}`); } else { s[slot] = info.id; G.toast(`Now wearing: ${info.name}` + tip(info), 4); } G.store(); }
      else { if (!G.pay(info.price, info.name)) return; s.owned.push(info.id); s[slot] = info.id; G.store(); G.toast(`Bought ${info.name}!` + (tip(info) || '\nCheck the mirror'), 5); G.audio.play('win'); burst(pos, 50, [0xffd23f, 0xff5c8a, 0x5ad1ff], 3, 1.2); }
      if (slot === 'outfit') s.weapon = null; G.store(); G.refreshHut(); G.player.dress(); me.look(furOf(s.color), wearOf(s.outfit)); refresh();
    };
    const bt = button(g, b, 0, .32, info.col || 0x35c759, buy); bt.zone = { get visible() { return Z.visible && I.visible; } }; b.build();
    all.push({ draw: () => { const s = G.save, own = s.owned.includes(info.id), on = s.color === info.id || s.outfit === info.id; lab.set([{ t: info.name, s: 1.2 }, on ? { t: info.kind === 'color' ? 'THIS IS YOU' : 'WEARING', c: '#7dff8a' } : own ? { t: 'OWNED - tap to wear', c: '#9fe4ff' } : { t: `£${info.price}`, c: '#ffd23f', s: 1.3 }, ...(info.perk ? [{ t: info.perk, c: '#ff9f43', s: .8 }] : []), ...(info.weapon && info.id !== 'hero' ? [{ t: '+ ' + WEAPONS[info.weapon].name, c: '#ffb3d9', s: .8 }] : [])], on ? '#174a22' : '#2b1a10'); } });
  };
  COLORS.forEach(([id, name, hex], i) => { const z = 9.6 - i * 1.72; if (z < -8) return; B.cyl(.62, .62, 1.3, 0xd5dbe2, -18.4, .75, z, { seg: 16 }); B.cyl(.55, .55, .06, hex, -18.4, 1.42, z, { c: false, j: 0, seg: 16 }); B.cyl(.63, .63, .5, hex, -18.4, .75, z, { c: false, j: 0, seg: 16 }); B.sph(.5, hex, -19.6, 3 + (i % 2) * .7, z, { s: [.12, 1.3, 1.2], j: 0 }); item(-16.9, z, .1, Math.PI / 2, { id, kind: 'color', name, price: id === 'brown' ? 0 : COLOR_PRICE, col: hex }); });
  OUTFITS.forEach((w, i) => { const s = i % 2 ? 1 : -1, x = s * (i % 4 < 2 ? 6.4 : 10.6), z = i < 4 ? 5.6 : -.6; B.cyl(1, 1.15, .5, 0x7d34c9, x, .35, z - 1.5, { seg: 18 }); const g = frozen(0x9a6a3a, w, false, 2); g.rotateY(Math.PI); g.translate(x, .6, z - 1.5); BI.raw(g); item(x, z, .1, 0, { ...w, kind: 'wear', noPole: true, sy: .9, sz: -.32 }); });
  ROBOTS.forEach((w, i) => { const x = [-13.5, -5.5, 5.5, 13.5][i]; B.cyl(1.4, 1.6, .5, 0x1a2433, x, 4.45, -12, { seg: 20 }); B.add(new THREE.TorusGeometry(1.45, .06, 6, 24), 0x37e6ff, { p: [x, 4.72, -12], r: [Math.PI / 2, 0, 0], mat: 'glow' }); const g = frozen(0x9a6a3a, w, true, 2.7); g.rotateY(Math.PI); g.translate(x, 4.7, -12); BI.raw(g, 'metal'); item(x, -9.6, 4.2, 0, { ...w, kind: 'wear', noPole: true, sy: .95, sz: -.32 }); });
  // the "mirror": a window with your double behind it, much faster than a real mirror
  B.box(5.5, .2, 5.2, 0xd6e4ee, 22.9, 0, 0, { j: 0 }); B.box(.2, 3.4, 5.2, 0xd6e4ee, 25.6, 1.6, 0, { j: 0 }); for (const s of [-1, 1]) { B.box(5.5, 3.4, .2, 0xc6d6e2, 22.9, 1.6, s * 2.6, { j: 0 }); B.box(.7, 3.4, .2, 0xffc933, W, 1.6, s * 2.55); } B.box(5.5, .2, 5.2, 0xd6e4ee, 22.9, 3.3, 0, { j: 0 }); B.box(.7, .2, 5.2, 0xffc933, W, 3.2, 0); B.box(.05, 3.2, 5.2, 0, W - .3, 1.6, 0, { hide: true });
  const gl = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 3.2), M.glass); put(I, gl, W - .31, 1.6, 0, -Math.PI / 2); put(I, sign(3, .6, ['MIRROR'], { px: 384, bg: '#ffc933', color: '#3a2a1c' }), W - .32, 3.7, 0, -Math.PI / 2);
  const me = new Monkey(Z, furOf(G.save.color), wearOf(G.save.outfit)), px = W - .3; B.build(); BI.build(); refresh(); G.refreshShop = () => { me.look(furOf(G.save.color), wearOf(G.save.outfit)); refresh(); };
  const flipP = v => { v.x = 2 * px - v.x; return v; }, zq = Z.quaternion.clone().invert(), flipQ = q => { const k = zq.clone().multiply(q); return new THREE.Quaternion(k.x, -k.y, -k.z, k.w); };
  G.updaters.push(() => {
    const P = G.player, l = toLocal(Z, P.head, V()); I.visible = Z.visible && Math.abs(l.x) < W + 3 && Math.abs(l.z) < D + 12; const on = me.g.visible = I.visible && l.x > px - 5 && l.x < px && Math.abs(l.z) < 5; if (!on) return;
    const q = flipQ(P.rig.quaternion.clone().setFromAxisAngle(V(0, 1, 0), P.yaw).multiply(P.headQ)), f = V(0, 0, -1).applyQuaternion(q), a = P.hands;
    me.pose(flipP(l), q, [flipP(toLocal(Z, a[1].pos, V())), flipP(toLocal(Z, a[0].pos, V()))], [flipQ(a[1].q), flipQ(a[0].q)], Math.atan2(-f.x, -f.z));
  });
}
