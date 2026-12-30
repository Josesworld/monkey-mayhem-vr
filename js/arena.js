// The fighting arena: a pit, a noisy crowd and sixteen rival monkeys who get tougher each time.
import * as THREE from 'three';
import { G, V, H0, M, Builder, zone, sign, put, button, toLocal, toWorld, clamp, lerp, burst, rnd, door } from './core.js';
import { Monkey, wearOf } from './monkey.js';
import { WEAPONS, weaponMesh, rivalShot, clearShots, segD } from './weapons.js';

// Fought in this order. hp = health, dmg = punch strength, wind = warning before a punch, gap = rest between punches, sp = speed, s = size
// weapon = what he fights with (see weapons.js)
// side = how much he dances around you, combo = quick extra punches in a row. The order can be changed freely: beaten rivals are remembered by name
const RIVALS = [
  { n: 'Bongo', weapon: 'stick', fur: 0xd98a3d, hp: 55, dmg: 5, wind: .85, gap: 2.1, sp: 1.7, s: .95 },
  { n: 'Disco Dizzy', weapon: 'records', fur: 0x9a6a3a, wear: 'disco', hp: 65, dmg: 6, wind: .78, gap: 1.8, sp: 2.2, s: .95, side: 2.6 },
  { n: 'Mango Mike', weapon: 'footy', fur: 0xf2a51f, wear: 'footy', hp: 80, dmg: 8, wind: .68, gap: 1.5, sp: 2, s: 1 },
  { n: 'Cheeky Chan', weapon: 'stars', fur: 0x9a9a9a, wear: 'ninja', hp: 90, dmg: 9, wind: .5, gap: 1.2, sp: 2.8, s: .95 },
  { n: 'Chomp', weapon: 'bone', fur: 0x7a4a25, wear: 'dino', hp: 105, dmg: 9, wind: .6, gap: 1.35, sp: 2.4, s: 1.1 },
  { n: 'Captain Coconut', weapon: 'cannon', fur: 0x7a4a25, wear: 'pirate', hp: 115, dmg: 10, wind: .58, gap: 1.25, sp: 2.3, s: 1.08 },
  { n: 'Bandage Bob', weapon: 'looroll', fur: 0xe6dcc0, wear: 'mummy', hp: 125, dmg: 15, wind: .85, gap: 1.5, sp: 1.4, s: 1.2 },
  { n: 'Merlin Munch', weapon: 'wand', fur: 0x8a63d2, wear: 'wizard', hp: 130, dmg: 11, wind: .5, gap: 1.1, sp: 2.5, s: 1.05 },
  { n: 'Count Bananula', weapon: 'bats', fur: 0xb9b4c6, wear: 'vampire', hp: 145, dmg: 10, wind: .5, gap: 1.5, sp: 2.7, s: 1.05, combo: 1 },
  { n: 'Ice Cube', weapon: 'snow', fur: 0xe8f3ff, hp: 160, dmg: 13, wind: .52, gap: 1.05, sp: 2.4, s: 1.25 },
  { n: 'El Mono Loco', weapon: 'hammer', fur: 0x7a4a25, wear: 'lucha', hp: 170, dmg: 10, wind: .5, gap: 1.7, sp: 2.7, s: 1.15, combo: 2 },
  { n: 'Rusty', weapon: 'bolt', fur: 0xffffff, wear: 'tin', hp: 185, dmg: 14, wind: .45, gap: 1, sp: 2.7, s: 1.15 },
  { n: 'Zog from Space', weapon: 'ray', fur: 0x9dff57, wear: 'alien', hp: 190, dmg: 13, wind: .45, gap: 1.1, sp: 3, s: 1, side: 2.4 },
  { n: 'Sir Bananalot', weapon: 'sword', fur: 0x9a6a3a, wear: 'knight', hp: 215, dmg: 17, wind: .62, gap: 1.1, sp: 2, s: 1.2 },
  { n: 'Lava Lenny', weapon: 'fire', fur: 0x3a2622, wear: 'lava', hp: 220, dmg: 12, wind: .45, gap: 1.2, sp: 2.6, s: 1.3, combo: 1 },
  { n: 'KING SILVERBACK', weapon: 'sceptre', fur: 0x55565e, wear: 'king', hp: 230, dmg: 16, wind: .42, gap: .9, sp: 2.8, s: 1.4 },
];
// EASY, NORMAL, HARD: h = pillar height in metres, fall = health lost if you fall off, the rest multiply the rival's own numbers
const LEVELS = {
  easy: { n: 'EASY', c: '#7dff8a', h: 6, fall: 15, hp: .85, dmg: .6, wind: 1.35, gap: 1.4, shot: .8, win: 100 },
  normal: { n: 'NORMAL', c: '#ffd23f', h: 9, fall: 30, hp: 1, dmg: 1, wind: 1, gap: 1, shot: 1, win: 100 },
  hard: { n: 'HARD', c: '#ff4d4d', h: 13, fall: 999, hp: 1.2, dmg: 1.25, wind: .8, gap: .75, shot: 1.2, win: 150 },
};
const level = () => LEVELS[G.save.level] || LEVELS.normal, pillars = () => G.save.fight !== 'ground';
const PZ = .85, PW = .7, TALL = 14; // the two pillars: how far from the middle, half their width, longest height
// saves from before the line-up grew only counted wins, in this order
const FIRST = ['Bongo', 'Mango Mike', 'Cheeky Chan', 'Captain Coconut', 'Merlin Munch', 'Ice Cube', 'Rusty', 'KING SILVERBACK'];
const beaten = () => G.save.beat ||= FIRST.slice(0, G.save.wins);
const R = 8, X = V(1, 0, 0), UP = V(0, 1, 0);
export function buildArena() {
  const Z = zone('arena', 0, 38), B = new Builder(Z), seats = [];
  B.cyl(R + .4, R + .4, .1, 0xe6c27a, 0, 0, 0, { seg: 40, j: .02 }); B.add(new THREE.RingGeometry(2.6, 2.8, 40), 0xc0392b, { p: [0, .06, 0], r: [-Math.PI / 2, 0, 0], j: 0 });
  const seg = 30; for (let i = 0; i < seg; i++) {
    const a = (i + .5) / seg * 6.2832, dz = Math.abs(((a + Math.PI) % 6.2832) - Math.PI); if (dz < .28) continue; // gap = entrance on the +z side
    const at = (r, y) => [Math.sin(a) * r, y, Math.cos(a) * r], w = r => 2 * r * Math.tan(Math.PI / seg) + .06;
    B.add(new THREE.BoxGeometry(w(R + .25), 1.5, .5), i % 2 ? 0xc0392b : 0xf5e6c8, { p: at(R + .25, .75), r: [0, a, 0], c: true });
    for (let k = 0; k < 4; k++) { const r = R + 1.1 + k * 1.15, h = 1.1 + k * .75; B.add(new THREE.BoxGeometry(w(r + .5), h, 1.2), k % 2 ? 0x9c6b3f : 0xb27c4a, { p: at(r, h / 2), r: [0, a, 0], c: true }); for (const o of [-.45, .45]) if (rnd() < .78) seats.push([Math.sin(a) * r + Math.cos(a) * o, h, Math.cos(a) * r - Math.sin(a) * o, a]); }
    if (i % 5 === 2) { B.cyl(.12, .16, 6, 0x6d4a2c, ...at(R + 5.6, 3)); B.add(new THREE.ConeGeometry(.3, .9, 7), 0xffa42e, { p: at(R + 5.6, 6.4), mat: 'glow' }); }
  }
  for (const s of [-1, 1]) { B.box(1, 5, 1, 0xb9472f, s * 3, 2.5, R + 1.2); B.sph(.6, 0xf0b323, s * 3, 6.4, R + 1.2); } B.box(7.4, 1.3, .5, 0x7d2418, 0, 5.4, R + 1.2, { c: false });
  put(Z, sign(6.8, 1.1, ['FIGHT ARENA'], { px: 512, bg: '#7d2418', color: '#ffd23f' }), 0, 5.4, R + 1.47);
  const board = put(Z, sign(4.4, 2.4, ['...'], { px: 640, edge: '#ffd23f', bg: '#1a1020' }), 0, 4.5, -R - .1); B.box(4.7, 2.7, .2, 0x3a2a1c, 0, 4.5, -R - .25, { c: false }); for (const s of [-1, 1]) B.cyl(.12, .12, 3.4, 0x3a2a1c, s * 2, 1.7, -R - .3);
  const go = button(Z, B, 1.6, 4.6, 0xff3b30, () => start()); const gs = put(Z, sign(1.3, .5, ['HIT TO FIGHT!'], { px: 384, bg: '#c0392b', color: '#fff' }), 1.6, 1.2, 4.3); B.cyl(.03, .03, 1.1, 0x222222, 1.6, .6, 4.25);
  // choose the kind of fight and how hard it is
  const opts = [[-1.4, 0x35c9ff, () => { G.save.fight = pillars() ? 'ground' : 'pillars'; }, () => [{ t: 'FIGHT TYPE', s: .8, c: '#9fe4ff' }, { t: pillars() ? 'HIGH PILLARS' : 'ON THE GROUND', s: 1.2, c: '#ffd23f' }, { t: 'tap to change', s: .7 }]], [-3, 0xff9f43, () => { const k = Object.keys(LEVELS); G.save.level = k[(k.indexOf(G.save.level || 'normal') + 1) % 3]; }, () => { const L = level(); return [{ t: 'LEVEL', s: .8, c: '#9fe4ff' }, { t: L.n, s: 1.3, c: L.c }, { t: `Win £${L.win} · tap to change`, s: .7 }]; }]].map(([x, col, change, text]) => {
    const lab = put(Z, sign(1.4, .62, ['...'], { px: 384, bg: '#1a1020', edge: '#ffd23f' }), x, 1.3, 4.3); B.cyl(.03, .03, 1.1, 0x222222, x, .6, 4.25); const draw = () => lab.set(text()); draw(); return { lab, draw, bt: button(Z, B, x, 4.6, col, () => { change(); G.store(); for (const o of opts) o.draw(); showNext(); }) };
  });
  B.build();
  // two stone pillars that rise out of the floor, and a rope held up by a balloon
  const mkPillar = (z, col) => { const g = new THREE.Group(); g.position.set(0, 0, z); Z.add(g); const b = new Builder(g); b.box(PW * 2 - .1, TALL, PW * 2 - .1, 0xa39a8a, 0, -TALL / 2 - .2, 0, { c: false }); for (let i = 0; i < 9; i++) b.box(PW * 2, .22, PW * 2, i % 2 ? col : 0x8a8172, 0, -1.4 - i * 1.5, 0, { c: false }); b.box(PW * 2, .2, PW * 2, 0xd8cdb8, 0, -.1, 0, { c: false }); for (const s of [-1, 1]) { b.box(PW * 2 + .04, .05, .05, col, 0, .0, s * PW, { c: false, mat: 'glow' }); b.box(.05, .05, PW * 2 + .04, col, s * PW, .0, 0, { c: false, mat: 'glow' }); } b.build(); return g; };
  const pilA = mkPillar(PZ, 0x35c9ff), pilB = mkPillar(-PZ, 0xff4d4d), RZ = PZ + PW + .14, ropeG = new THREE.Group(); ropeG.position.set(0, 0, RZ); Z.add(ropeG); { const b = new Builder(ropeG); b.cyl(.04, .04, TALL + 2, 0xe8c98a, 0, -TALL / 2, 0, { c: false, seg: 6 }); for (let i = 0; i < 30; i++) b.sph(.065, i % 2 ? 0xff5c8a : 0xc99a5b, 0, .8 - i * .5, 0, { d: 1, j: 0 }); b.sph(.8, 0xff4d6d, 0, 2.2, 0, { d: 2, smooth: true, j: 0, s: [1, 1.15, 1] }); b.build(); }
  const solidA = door(Z, [-PW, -1, PZ - PW], [PW, 0, PZ + PW]), solidB = door(Z, [-PW, -1, -PZ - PW], [PW, 0, -PZ + PW]), ropeAt = toWorld(Z, 0, 0, RZ), rope = { x: ropeAt.x, z: ropeAt.z, y1: 0, k: 2, on: false, over: toWorld(Z, 0, 0, PZ - .15) }; G.ropes.push(rope); let top = 0;
  const setTop = y => { top = y; const on = y > .02; pilA.visible = pilB.visible = ropeG.visible = solidA.on = solidB.on = rope.on = on; pilA.position.y = pilB.position.y = ropeG.position.y = y; solidA.box.max.y = solidB.box.max.y = y; rope.y1 = H0 + y + 1.15; }; setTop(0);
  // crowd
  const crowd = new THREE.InstancedMesh(lowCrowd(), M.lit, seats.length); const o = new THREE.Object3D(), cc = new THREE.Color(); 
  const pal = [0x7a4a25, 0x9a6a3a, 0xd98a3d, 0x55565e, 0xd42a24, 0x2262e0, 0xf6cf1f, 0x2fa336, 0xf56bb4]; seats.forEach((s, i) => crowd.setColorAt(i, cc.set(pal[i % pal.length]))); crowd.frustumCulled = false; Z.add(crowd); let excite = .25;
  const drawCrowd = T => { seats.forEach((s, i) => { const b = Math.max(0, Math.sin(T * (3 + (i % 5) * .5) + i * 1.7)) * excite; o.position.set(s[0], s[1] + b * .45, s[2]); o.rotation.set(0, s[3], 0); o.updateMatrix(); crowd.setMatrixAt(i, o.matrix); }); crowd.instanceMatrix.needsUpdate = true; };

  // ---- the fight ----
  const F = G.fight = { on: false, st: 'idle' }; F.where = () => p; F.spots = () => F.on && ['move', 'aim', 'wind', 'hit'].includes(F.st) ? F.sp : null; F.shot = d => { if (!F.spots()) return; F.hp -= d; knock(d); if (d >= 6) F.stun = Math.max(F.stun, .25); F.lean = Math.max(F.lean, d >= 6 ? .8 : .3); drawBars(); if (F.hp <= 0) end(true); }; let foe = null, bars = null; const c = Z.position, q = new THREE.Quaternion(), hq = [new THREE.Quaternion(), new THREE.Quaternion()], hand = [V(), V()], p = V(), fist = V(), aim = V(), from = V();
  // on the pillars every hit shoves him backwards, more and more as his health drops
  const knock = d => { if (!F.pil) return; const P = G.player, x = p.x - P.head.x, z = p.z - P.head.z, n = Math.hypot(x, z) || 1, k = Math.min(2.4, d * .1 * (1 + 1.5 * (1 - clamp(F.hp / F.r.hp, 0, 1))) * Math.sqrt(60 / F.r.hp)); F.kx += x / n * k; F.kz += z / n * k; };
  const nextUp = () => { const done = beaten(), next = RIVALS.find(v => !done.includes(v.n)), r = { ...(next || RIVALS[RIVALS.length - 1]) }; r.id = r.n; if (!next) { const e = Math.max(1, G.save.wins - RIVALS.length + 1); r.n = 'KING SILVERBACK ' + '★'.repeat(Math.min(e, 5)); r.hp += e * 25; r.dmg += e; } return r; };
  const showNext = () => { const r = nextUp(); board.set([{ t: 'NEXT FIGHTER', c: '#9fe4ff' }, { t: r.n, s: 1.7, c: '#ffd23f' }, { t: 'Weapon: ' + WEAPONS[r.weapon].name, c: '#ff9f43' }, { t: `Win £${level().win}   ·   Beaten: ${beaten().length} of ${RIVALS.length}`, c: '#7dff8a' }, { t: 'Raise your fists to block, and dodge the shots!', s: .8 }]); }; G.refreshArena = showNext; showNext();
  const drawBars = () => { const f = F.r; bars.set([{ t: f.n, c: '#ffd23f', s: 1.2 }, { t: '█'.repeat(Math.ceil(clamp(F.hp / f.hp, 0, 1) * 14)) || ' ', c: '#ff4d4d' }, { t: 'YOU ' + Math.max(0, Math.ceil(G.player.hp)), c: '#7dff8a', s: .9 }], 'rgba(10,8,20,.72)'); };
  function start() {
    if (F.on) return; const L = F.L = level(), r = F.r = nextUp(); r.gap0 = r.gap; r.hp = Math.round(r.hp * L.hp); r.dmg *= L.dmg; r.wind *= L.wind; r.gap *= L.gap; const w = r.wear && wearOf(r.wear); Object.assign(F, { on: true, st: 'count', t: 3.2, n: 4, hp: r.hp, side: 1, cool: 1, combo: 0, shotT: .7, back: 0, w: WEAPONS[r.weapon], stun: 0, hitT: [0, 0], pil: pillars(), kx: 0, kz: 0, vy: 0, gy: H0 + .05, nag: 0, blk: 0, arm: 1, phase: 0, lean: 0 }); G.player.hp = 100; G.onMoney?.();
    foe = new Monkey(G.scene, r.fur, w, { s: r.s }); F.wm = weaponMesh(r.weapon); F.wm.scale.setScalar(r.s * 1.1); G.scene.add(F.wm); clearShots(); p.set(0, 0, F.pil ? -PZ : -4).applyMatrix4(Z.matrixWorld); if (F.pil) { F.st = 'climb'; G.audio.play('growl'); } for (const o of opts) o.bt.on = o.bt.mesh.visible = o.lab.visible = false; F.y = 0; go.on = false; go.mesh.visible = gs.visible = false; bars ||= sign(1.1, .5, ['...'], { px: 384, alpha: true, bg: 'rgba(10,8,20,.72)', fog: false }); if (!bars.parent) G.scene.add(bars); bars.visible = true; drawBars(); excite = .6; G.audio.play('ook'); board.set([{ t: 'FIGHT!', s: 2, c: '#ff4d4d' }, r.n]);
  }
  function end(win) {
    F.st = win ? 'ko' : 'won'; F.t = win ? 4.5 : 3; excite = 1; G.audio.play('bell'); G.audio.play('cheer');
    if (win) { const done = beaten(); if (!done.includes(F.r.id)) done.push(F.r.id); G.save.wins++; G.earn(F.L.win); G.audio.play('win'); G.toast(`YOU WIN! +£${F.L.win}\n${F.r.n} is knocked ${F.pil ? 'off his pillar' : 'out'}`, 5); burst(p.clone().setY(F.gy + 1.4), 90, [0xffd23f, 0xff5c8a, 0x5ad1ff, 0x7dff8a], 4, 1.8); }
    else { G.save.losses++; G.store(); G.audio.play('lose'); G.toast(`KNOCKED OUT!\nNo prize this time. Fighting is free, so try again!`, 5); }
  }
  function clear() { F.on = false; F.st = 'idle'; clearShots(); if (foe) { G.scene.remove(foe.g, F.wm); foe = null; } bars.visible = false; go.on = true; go.mesh.visible = gs.visible = true; for (const o of opts) o.bt.on = o.bt.mesh.visible = o.lab.visible = true; excite = .25; G.player.hp = 100; G.onMoney?.(); showNext(); }
  const armour = () => wearOf(G.save.outfit)?.armour || 1, tip = V(), wdir = V(), wq = new THREE.Quaternion(), NZ = V(0, 0, -1), mid = V();
  // one of his shots flies L metres: does it reach you, or your fists or weapon first?
  F.incoming = (s, L) => {
    if (!F.on || F.st === 'won' || F.st === 'ko' || F.st === 'bye') return true; const P = G.player, e = s.p.clone().addScaledVector(s.d, L); mid.copy(P.head); mid.y -= .32;
    if (P.vr && P.hands.some(h => h.active && segD(h.pos, s.p, e) < .19) || P.tip && [.35, .7, 1].some(k => segD(wdir.lerpVectors(P.hands[1].pos, P.tip, k), s.p, e) < .15) && (P.vr || P.punchT[1] > 0)) { G.audio.play('block'); G.toast('BLOCKED!', .7); P.buzz(0, .5, 60); P.buzz(1, .5, 60); return true; }
    if (segD(P.head, s.p, e) < .2 || segD(mid, s.p, e) < .25) { hurtMe(s.dmg * armour()); if (F.pil) { P.vel.x += s.d.x * 1.6; P.vel.z += s.d.z * 1.6; } return true; } return Math.hypot(e.x - c.x, e.z - c.z) > R + .3 && e.y < H0 + 1.5;
  };
  F.cancel = () => { if (F.on) clear(); };
  const hurtMe = d => { const P = G.player; P.hp -= d; G.audio.play('ouch'); G.flash(.5); P.buzz(0, 1, 160); P.buzz(1, 1, 160); drawBars(); G.onMoney?.(); if (P.hp <= 0) end(false); };

  G.updaters.push((dt, T) => {
    if (!Z.visible) return; const P = G.player, near = P.head.distanceTo(Z.position); if (near < 45) drawCrowd(T);
    const goal = F.on && F.pil ? F.L.h : 0; if (top !== goal) setTop(top < goal ? Math.min(goal, top + 5 * dt) : Math.max(goal, top - 5 * dt)); if (!F.on) return;
    const r = F.r, s = r.s, live = F.st !== 'ko' && F.st !== 'won' && F.st !== 'count' && F.st !== 'climb';
    // nobody leaves the ring during a fight
    const l = toLocal(Z, P.head, V()), lr = Math.hypot(l.x, l.z); if (lr > R + 3) { clear(); return; } if (F.st !== 'ko' && F.st !== 'won' && lr > R - .3) { const k = (R - .3) / lr, w = toWorld(Z, l.x * k, l.y, l.z * k); P.rig.position.x += w.x - P.head.x; P.rig.position.z += w.z - P.head.z; P.sync(); }
    if (F.pil) {
      if (F.st !== 'ko') F.gy = H0 + top; if (F.st === 'climb') { F.nag -= dt; if (F.nag <= 0) { F.nag = 9; G.toast(P.vr ? 'CLIMB THE ROPE!\nHold GRIP and pull yourself up' : 'CLIMB THE ROPE!\nWalk into the pillar to climb it', 3.5); } if (top === F.L.h && l.y > top + .3 && Math.abs(l.x) < PW + .15 && Math.abs(l.z - PZ) < PW + .1) { F.st = 'count'; F.t = 3.2; F.n = 4; G.audio.play('cheer'); G.toast('Knock him off!', 1); } }
      else if ((live || F.st === 'count') && l.y < top) { // you fell off
        clearShots(); F.combo = 0; F.stun = 0; G.audio.play('whoosh'); if (F.L.fall > 100) { P.hp = 0; drawBars(); G.onMoney?.(); end(false); } else { P.hp -= F.L.fall; drawBars(); G.onMoney?.(); if (P.hp <= 0) end(false); else { F.st = 'climb'; F.nag = 3.5; G.toast(`YOU FELL! -${F.L.fall} health\nClimb back up`, 3); } } }
      p.x += F.kx * dt; p.z += F.kz * dt; const f = Math.exp(-5 * dt); F.kx *= f; F.kz *= f;
      const lp = toLocal(Z, p, V()), off = Math.max(Math.abs(lp.x), Math.abs(lp.z + PZ)); if (live && F.st !== 'climb' && off > PW + .1 && F.hp > 0) { F.hp = 0; drawBars(); end(true); }
    }
    if (F.st === 'count') { F.t -= dt; const n = Math.ceil(F.t); if (n !== F.n) { F.n = n; if (n > 0) { G.toast(String(n), .9); G.audio.play('beep'); } } if (F.t <= 0) { F.st = 'move'; F.cool = .6; G.toast('FIGHT!', 1); G.audio.play('go'); G.audio.play('cheer'); } }
    const dx = P.head.x - p.x, dz = P.head.z - p.z, dist = Math.hypot(dx, dz) || .01, ux = dx / dist, uz = dz / dist, yaw = Math.atan2(-ux, -uz), want = .98 + (s - 1) * .4;
    F.phase += dt * r.sp * 3.2; F.stun = Math.max(0, (F.stun || 0) - dt); F.lean = lerp(F.lean, 0, 1 - Math.exp(-6 * dt)); let mv = 0;
    if (F.st === 'move') {
      F.cool -= dt; F.shotT -= dt; F.back -= dt; const far = F.back > 0 && !F.pil; mv = clamp((dist - (far ? 3.6 : want)) * 3, -1, 1) * r.sp * (F.stun > 0 ? .15 : 1); if (Math.random() < dt * .5) F.side *= -1; const sd = dist < 2.4 ? F.side * r.sp * .32 * (r.side || 1) : 0; if (!F.pil) { p.x += (ux * mv - uz * sd) * dt; p.z += (uz * mv + ux * sd) * dt; }
      else { const go = toWorld(Z, clamp(l.x * .5 + Math.sin(F.phase * .3) * .22 * (r.side || 1), -.4, .4), 0, -PZ + .42), gx = go.x - p.x, gz = go.z - p.z, gd = Math.hypot(gx, gz), st = Math.min(gd, r.sp * .38 * (F.stun > 0 ? .1 : 1) * dt); mv = 0; if (gd > .01) { p.x += gx / gd * st; p.z += gz / gd * st; } }
      if (F.w.gun && F.shotT <= 0 && dist > (F.pil ? 1 : 1.7) && F.stun <= 0) { F.st = 'aim'; F.t = F.tt = .4 + r.wind * .5; G.audio.play('charge', F.t * 2); }
      else if (F.cool <= 0 && !far && dist < want + .35 + (F.pil ? .25 + (F.w.club ? F.w.club.len * s * .8 : 0) : 0) && F.stun <= 0) { F.st = 'wind'; F.t = r.wind * (.8 + Math.random() * .4); if (F.combo > 0) F.t = Math.max(.3, F.t * .6); F.tt = F.t; F.arm = F.w.club ? 1 : F.arm ^ 1; F.low = Math.random() < .25; }
    } else if (F.st === 'aim') { // holds still and points at you, then fires at where you are
      F.t -= dt; if (F.stun > 0) { F.st = 'move'; F.shotT = 1; } else if (F.t <= 0) { F.st = 'move'; F.shotT = (1.9 + Math.random() * 1.5) * r.gap / r.gap0 * (F.pil ? .8 : 1); F.back = Math.min(F.back, .3); wdir.copy(P.head).sub(F.wm.position); wdir.y -= .1; rivalShot(r.weapon, F.wm.position.clone().addScaledVector(wdir.normalize(), .3), wdir.clone(), r.dmg * .7, (3 + r.sp * 1.3) * F.L.shot); F.lean = .25; }
    } else if (F.st === 'wind') { F.t -= dt; if (F.stun > 0) { F.st = 'move'; F.cool = .5; F.combo = 0; } else if (F.t <= 0) { F.st = 'hit'; F.t = .17; F.done = false; aim.copy(P.head); if (F.low) aim.y -= .3; from.copy(hand[F.arm]); if (F.w.club) aim.addScaledVector(wdir.subVectors(aim, from).normalize(), -F.w.club.len * s * .85); G.audio.play('swing'); } }
    else if (F.st === 'hit') { F.t -= dt; if (F.t <= -.14) { F.st = 'move'; F.combo = F.combo > 0 ? F.combo - 1 : r.combo || 0; F.cool = F.combo > 0 ? .1 : r.gap * (.7 + Math.random() * .7); if (F.w.gun && !F.combo && Math.random() < .45) { F.back = 2.2; F.shotT = Math.min(F.shotT, .6); } } }
    if (dist < .62 && live && !F.pil) { p.x -= ux * (.62 - dist); p.z -= uz * (.62 - dist); }
    const ox = p.x - c.x, oz = p.z - c.z, or = Math.hypot(ox, oz); if (or > R - .5) { p.x = c.x + ox * (R - .5) / or; p.z = c.z + oz * (R - .5) / or; }
    if (F.pil && F.st === 'ko') { const lp = toLocal(Z, p, V()); if (Math.max(Math.abs(lp.x), Math.abs(lp.z + PZ)) < 1.05) { p.x -= ux * 3.5 * dt; p.z -= uz * 3.5 * dt; } else { p.x -= ux * dt * (F.gy > H0 + .1 ? 1.2 : 0); p.z -= uz * dt * (F.gy > H0 + .1 ? 1.2 : 0); F.vy -= 9.8 * dt; const was = F.gy; F.gy = Math.max(H0 + .05, F.gy + F.vy * dt); if (was > H0 + .06 && F.gy <= H0 + .06) { G.audio.play('slam'); burst(p.clone().setY(H0 + .3), 40, [0xe8d3a0, 0xffffff], 3, .8); } } }
    // pose
    const ko = F.st === 'ko' ? clamp((4.5 - F.t) * 2.2, 0, 1) : 0, g = F.pil ? F.gy : H0 + .05, lunge = F.st === 'hit' ? .3 * clamp(1 - Math.abs(F.t) / .17, 0, 1) : 0, bob = Math.abs(Math.sin(F.phase)) * (Math.abs(mv) > .3 ? .13 : .04);
    const win = F.st === 'won', head = V(p.x + ux * (lunge - F.lean * .35), g + lerp(.62 * s + bob + (win ? Math.abs(Math.sin(T * 7)) * .3 : 0), .2 * s, ko), p.z + uz * (lunge - F.lean * .35)); if (ko) { head.x -= ux * ko * .5; head.z -= uz * ko * .5; }
    q.setFromAxisAngle(UP, yaw).multiply(hq[0].setFromAxisAngle(X, ko * 1.4 + F.lean * .8 + (win ? .3 : 0)));
    const at = (sd, y, f) => V(head.x - uz * sd * s + ux * f * s, y, head.z + ux * sd * s + uz * f * s);
    for (let i = 0; i < 2; i++) {
      const sd = i ? 1 : -1, w = Math.sin(F.phase + (i ? Math.PI : 0)); let t, rx = 0;
      if (ko) { t = at(sd * .5, g + .06, -.3); rx = -.1; } else if (win) { t = at(sd * .42, head.y + .35 * s + Math.sin(T * 9 + i * 2) * .1, .05); rx = 1.3; }
      else if (dist > 1.9 || F.st === 'count') { t = at(sd * .3, g + .05 + Math.max(0, w) * .22, .16 + w * -.2); rx = -.3; }
      else { t = at(sd * .2, head.y - .1 * s + w * .03, .34); rx = .7; }
      if (i && F.st === 'aim') { t = at(.2, head.y - .06 * s, .42); rx = 0; }
      if (i === F.arm && F.st === 'wind') { const k = 1 - F.t / F.tt; t = at(sd * .36, head.y + (F.low ? -.15 : .16) * s, .3 - .55 * k); rx = .4; }
      if (i === F.arm && F.st === 'hit') { const k = clamp(1 - F.t / .17, 0, 1); t = from.clone().lerp(aim, k); hand[i].copy(t); } else hand[i].lerp(t, 1 - Math.exp(-18 * dt));
      hq[i].setFromAxisAngle(UP, yaw).multiply(new THREE.Quaternion().setFromAxisAngle(X, rx));
    }
    foe.pose(head, q, hand, hq, yaw, -ko * 1.2); bars.position.set(head.x, head.y + .55 * s + .12, head.z); bars.lookAt(P.head);
    // his weapon: points at you to shoot or strike, otherwise rests in his hand
    if (F.st === 'aim' || (F.st === 'hit' && F.arm)) { wdir.copy(P.head).sub(hand[1]); if (F.st === 'hit' && F.low) wdir.y -= .3; wq.setFromUnitVectors(NZ, wdir.normalize()); } else wq.setFromAxisAngle(UP, yaw).multiply(hq[0].setFromAxisAngle(X, F.w.club ? (F.st === 'wind' ? 1.7 : .9) : F.w.gun ? .25 : 0));
    F.wm.quaternion.slerp(wq, 1 - Math.exp(-22 * dt)); F.wm.position.copy(hand[1]); F.wm.scale.setScalar(s * 1.1 * (F.st === 'aim' ? 1 + .25 * (1 - F.t / F.tt) : 1)); F.close = dist < 1.9;
    // his punch lands?
    if (F.st === 'hit' && !F.done) {
      fist.copy(hand[F.arm]); tip.copy(fist); if (F.arm && F.w.club) tip.addScaledVector(wdir, F.w.club.len * s); if (P.hands.some(h => h.active && (segD(h.pos, fist, tip) < .2 || h.i && P.tip && segD(tip, h.pos, P.tip) < .18) && h.pos.distanceTo(P.head) > .12) && P.vr) { F.done = true; F.stun = .35; G.audio.play('block'); G.toast('BLOCKED!', .7); P.buzz(0, .5, 60); P.buzz(1, .5, 60); }
      else { const b = P.head.clone(); b.y -= .32; if (segD(P.head, fist, tip) < .27 || segD(b, fist, tip) < .3) { F.done = true; if (F.arm && F.w.club?.snd) G.audio.play(F.w.club.snd); { const k = F.pil ? 2.2 : 1.2; P.vel.x += ux * k; P.vel.z += uz * k; } hurtMe(r.dmg * (.85 + Math.random() * .3) * armour()); if (F.st === 'won') return; } }
    }
    // your punch lands?
    const tum = V(head.x, head.y - .33 * s, head.z); F.sp = [[head, .22 * s], [tum, .27 * s]];
    if (live) for (const h of P.hands) {
      if (F.hitT[h.i] > 0) { F.hitT[h.i] -= dt; continue; } if (!h.active) continue; const sp = P.vr ? h.speed : (P.punchT[h.i] > .06 && P.punchT[h.i] < .2 ? 3.6 : 0); if (sp < 1.5) continue;
      const cl = h.i && P.tip ? WEAPONS[G.weapon()].club : null, end2 = cl ? P.tip : h.pos, a = segD(head, h.pos, end2) < .13 + .19 * s, b = segD(tum, h.pos, end2) < .12 + .24 * s; if (!a && !b) continue; const tow = -(h.wv.x * ux + h.wv.z * uz); if (P.vr && (cl ? tow < -sp * .6 : tow < sp * .15 && Math.abs(h.wv.y) < sp * .7)) continue; // pulling back, not punching
     
      const pw = wearOf(G.save.outfit)?.power || 1, d = clamp((sp - .6) * 3.6, 3, cl ? 12 : 17) * (a ? 1 : .65) * pw * (cl?.hit || 1); F.hp -= d; knock(d); F.hitT[h.i] = cl?.cool || .24; if (cl?.snd) G.audio.play(cl.snd); F.stun = Math.max(F.stun, clamp(sp * .07, .12, .4)); F.lean = a ? 1 : .5; p.x -= ux * sp * .035; p.z -= uz * sp * .035; G.audio.play('punch', clamp(sp / 4, .5, 1)); P.buzz(h.i, clamp(sp / 5, .4, 1), 90); burst(end2, a ? 14 : 7, [0xffffff, 0xffd23f, 0xff8a1e], 2.2, .45); drawBars(); if (Math.random() < .25) G.audio.play('ook'); if (F.hp <= 0) { end(true); break; }
    }
    if (F.st === 'ko' || F.st === 'won') { F.t -= dt; if (F.t <= 0) { const lost = F.st === 'won'; if (lost) { G.fadeTo(() => { clear(); P.place(toWorld(Z, 0, .7, R + 3.5), Z.rotation.y); }); F.st = 'bye'; F.t = 9; } else clear(); } }
  });
}
// very simple monkeys for the stands, about 200 triangles each
export function lowCrowd() {
  const B = new Builder(new THREE.Group()), fa = 0xffdcb8, h = 1; B.sph(.2, 0xffffff, 0, .62, 0, { smooth: true, j: 0 }); B.sph(.13, fa, 0, .59, -.1, { j: 0, s: [1.1, .95, .8] }); for (const x of [-1, 1]) { B.sph(.07, 0xffffff, x * .2, .65, 0, { d: 0, j: 0 }); B.sph(.028, 0x120b08, x * .06, .66, -.19, { d: 0, j: 0 }); B.beam(V(x * .16, .38, 0), V(x * .4, .82, -.1), .045, 0xffffff, { seg: 5, j: 0 }); } B.sph(.2, 0xffffff, 0, .25, 0, { s: [1, 1.3, .9], j: 0 });
  B.build(); return B.zone.children[0].geometry;
}
