// Every weapon in the game: what it looks like, how hard it hits, and the Weapon Hut that sells the cheap ones.
// gun  = shoots or throws: p what flies out, dmg damage, cool seconds between shots, sp speed, range how far (metres), snd sound
// club = swing it: len how long, hit damage compared with a bare fist, cool seconds between hits
// price = sold in the Weapon Hut. The others come with an outfit (see `weapon:` in monkey.js) or belong to a rival (see arena.js)
import * as THREE from 'three';
import { G, V, M, H0, Builder, zone, sign, put, button, burst, groundY, castRay } from './core.js';
import { wearOf, frozen } from './monkey.js';

const n = { c: false, j: 0 }, RX = [Math.PI / 2, 0, 0], T = (r, t, a) => new THREE.TorusGeometry(r, t, 8, 16, a);
const grip = (b, c = 0x3a2a1c) => b.box(.036, .1, .05, c, 0, -.015, -.01, { ...n, r: [.25, 0, 0] });
const pipe = (b, r0, r1, L, c, y, z, o = {}) => b.cyl(r1, r0, L, c, 0, y, z, { ...n, r: [-Math.PI / 2, 0, 0], seg: 12, ...o }); // r0 = back, r1 = front
const ring = (b, r, t, c, y, z, o = {}) => b.add(T(r, t), c, { p: [0, y, z], j: 0, ...o });
const ball = (b, r, c, x, y, z, o = {}) => b.sph(r, c, x, y, z, { d: 2, smooth: true, j: 0, ...o });

export const WEAPONS = {
  // ---- sold in the Weapon Hut ----
  stick: { name: 'Bamboo Stick', price: 5, club: { len: .62, hit: 1.2, cool: .4 }, make: b => { pipe(b, .02, .02, .74, 0xb8c95a, 0, -.27); for (const z of [-.05, -.24, -.43, -.6]) ring(b, .02, .006, 0x7f9136, 0, z); } },
  water: { name: 'Water Pistol', price: 5, gun: { p: 'drop', dmg: 2, cool: .22, sp: 13, snd: 'squirt' }, make: b => { grip(b, 0xff8a1e); b.box(.045, .06, .2, 0x35c9ff, 0, .055, -.08, n); ball(b, .05, 0x7dff8a, 0, .125, -.04); pipe(b, .014, .01, .1, 0xff8a1e, .06, -.22); } },
  sling: { name: 'Coconut Slingshot', price: 10, gun: { p: 'coconut', dmg: 7, cool: .65, sp: 13, snd: 'throw' }, make: b => { b.cyl(.017, .02, .16, 0x8a5a2e, 0, -.01, -.02, n); for (const s of [-1, 1]) { b.beam(V(0, .06, -.02), V(s * .075, .17, -.05), .014, 0x8a5a2e, n); b.beam(V(s * .075, .165, -.05), V(0, .13, .05), .005, 0xd42a24, n); } ball(b, .035, 0x5f3b1e, 0, .13, .05); } },
  bananagun: { name: 'Banana Blaster', price: 15, gun: { p: 'banana', dmg: 4.5, cool: .36, sp: 14, snd: 'pew' }, make: b => { grip(b, 0x5b4a1c); b.add(T(.2, .035, 1.7), 0xf6cf1f, { p: [0, -.09, -.13], r: [0, Math.PI / 2, 0], j: 0 }); b.add(T(.2, .035, 1.7), 0xf6cf1f, { p: [0, -.09, -.13], r: [0, -Math.PI / 2, 0], j: 0 }); pipe(b, .03, .04, .06, 0x5b4a1c, .07, -.29); } },
  hammer: { name: 'Squeaky Hammer', price: 15, club: { len: .6, hit: 1.6, cool: .55, snd: 'squeak' }, make: b => { pipe(b, .018, .018, .58, 0xf6cf1f, 0, -.2); b.cyl(.085, .085, .24, 0xe02828, 0, 0, -.54, { ...n, seg: 14 }); for (const y of [-.12, .12]) b.cyl(.095, .095, .03, 0xf6cf1f, 0, y, -.54, { ...n, seg: 14 }); } },
  pie: { name: 'Pie Thrower', price: 20, gun: { p: 'pie', dmg: 13, cool: 1.15, sp: 10, r: .06, snd: 'throw', hitSnd: 'splat' }, make: b => { grip(b); b.box(.06, .03, .26, 0xc99a5b, 0, .05, -.1, n); b.cyl(.1, .075, .035, 0xd9a55a, 0, .085, -.16, { ...n, seg: 14 }); ball(b, .085, 0xfff6e0, 0, .1, -.16, { s: [1, .45, 1] }); ball(b, .018, 0xe02828, 0, .145, -.16); } },
  glove: { name: 'Boing Glove', price: 25, gun: { p: 'glove', dmg: 15, cool: 1, sp: 12, range: 4.5, r: .06, snd: 'boing' }, make: b => { grip(b); b.box(.08, .08, .14, 0x2262e0, 0, .05, -.05, n); for (let i = 0; i < 4; i++) ring(b, .03, .007, 0xc9d0dc, .05, -.14 - i * .025); ball(b, .07, 0xe02828, 0, .05, -.29); ball(b, .03, 0xe02828, -.06, .07, -.26); } },
  bubble: { name: 'Bubble Cannon', price: 30, gun: { p: 'bubble', dmg: 2.5, cool: .18, sp: 9, r: .05, snd: 'blip', hitSnd: 'pop' }, make: b => { grip(b, 0x7d34c9); pipe(b, .045, .045, .2, 0xf56bb4, .06, -.06); pipe(b, .04, .085, .12, 0xb57bff, .06, -.21); ring(b, .085, .012, 0xf6cf1f, .06, -.27); ball(b, .045, 0x9fe4ff, 0, .14, -.03); } },
  // ---- come with outfits ----
  blaster: { name: 'Super Blaster', own: true, gun: { dmg: 4, cool: .26 } }, // built in powers.js, with its beam
  footy: { name: 'Football Launcher', gun: { p: 'football', dmg: 8, cool: .65, sp: 15, r: .05, snd: 'thump' }, make: b => { grip(b); pipe(b, .06, .075, .26, 0xd01f2b, .07, -.12); for (const z of [0, -.24]) ring(b, .074, .012, 0xffffff, .07, z); ball(b, .06, 0xffffff, 0, .07, -.25); } },
  pan: { name: 'Frying Pan', club: { len: .5, hit: 1.7, cool: .48, snd: 'clang' }, make: b => { pipe(b, .018, .016, .34, 0x3a2a1c, 0, -.09); b.cyl(.14, .12, .035, 0x2b2f38, 0, 0, -.4, { ...n, r: [0, 0, Math.PI / 2], seg: 18 }); b.cyl(.115, .115, .04, 0x4a505c, 0, 0, -.4, { ...n, r: [0, 0, Math.PI / 2], seg: 18 }); } },
  cannon: { name: 'Coconut Cannon', gun: { p: 'coconut', dmg: 14, cool: 1, sp: 14, r: .05, snd: 'boom' }, make: b => { grip(b, 0x6d4a2c); pipe(b, .06, .05, .3, 0x2b2f38, .07, -.12); for (const z of [.01, -.1, -.26]) ring(b, .058, .01, 0xe8bb3a, .07, z); ball(b, .03, 0xe8bb3a, 0, .07, .05); } },
  wand: { name: 'Magic Wand', gun: { p: 'spark', dmg: 7, cool: .48, sp: 13, r: .05, snd: 'magic' }, make: b => { pipe(b, .014, .01, .34, 0x4a2a6a, 0, -.12); b.add(new THREE.OctahedronGeometry(.05), 0xf5d142, { p: [0, 0, -.33], mat: 'glow', j: 0 }); ring(b, .015, .005, 0xf5d142, 0, -.02); } },
  stars: { name: 'Ninja Stars', gun: { p: 'star', dmg: 4, cool: .29, sp: 17, snd: 'throw' }, make: b => { for (let k = 0; k < 3; k++) star(b, k * .03 - .03, .03 + k * .008, -.09 - k * .015, k * .4); } },
  sceptre: { name: 'Golden Sceptre', gun: { p: 'coin', dmg: 7, cool: .55, sp: 14, snd: 'coin' }, club: { len: .6, hit: 1.7, cool: .48 }, make: b => { pipe(b, .018, .018, .6, 0xf0b323, 0, -.2); ball(b, .065, 0xe02828, 0, 0, -.55); for (const r of [0, Math.PI / 2]) b.add(T(.075, .01), 0xf5c02c, { p: [0, 0, -.55], r: [0, Math.PI / 2, r], j: 0 }); ball(b, .03, 0xf5c02c, 0, 0, .11); } },
  ray: { name: 'Ray Gun', gun: { p: 'zapring', dmg: 5, cool: .32, sp: 16, r: .04, snd: 'ray' }, make: b => { grip(b, 0xff8a1e); ball(b, .06, 0xf2f4f8, 0, .06, -.04, { s: [.9, 1, 1.5] }); pipe(b, .025, .012, .16, 0xc9d0dc, .06, -.2); [.05, .04, .03].forEach((r, i) => ring(b, r, .007, 0xff8a1e, .06, -.15 - i * .045)); b.sph(.022, 0x7dff8a, 0, .06, -.29, { mat: 'glow', j: 0 }); } },
  bolt: { name: 'Bolt Gun', gun: { p: 'nut', dmg: 5, cool: .32, sp: 15, snd: 'clack' }, make: b => { grip(b, 0x7c8794); b.box(.06, .08, .2, 0xaab4c0, 0, .055, -.07, n); pipe(b, .03, .03, .12, 0x7c8794, .06, -.22, { seg: 6 }); b.sph(.02, 0x35e05a, 0, .105, -.05, { mat: 'glow', j: 0 }); } },
  laser: { name: 'Laser Cannon', gun: { p: 'laser', dmg: 6, cool: .3, sp: 24, snd: 'zap' }, make: b => { grip(b, 0x1a2433); b.box(.07, .08, .26, 0x2a62d8, 0, .06, -.08, n); for (const x of [-.02, .02]) b.cyl(.012, .012, .16, 0x1a2433, x, .06, -.28, { ...n, r: RX }); b.box(.03, .012, .2, 0xff2a2a, 0, .105, -.08, { ...n, mat: 'glow' }); } },
  coins: { name: 'Coin Cannon', gun: { p: 'coin', dmg: 5, cool: .22, sp: 16, snd: 'blip' }, make: b => { grip(b, 0xa8701a); pipe(b, .055, .065, .26, 0xf0b323, .07, -.1); ring(b, .065, .012, 0xffdf6b, .07, -.23); b.cyl(.05, .035, .06, 0xa8701a, 0, .15, -.05, { ...n, seg: 12 }); } },
  rocket: { name: 'Rocket Launcher', gun: { p: 'rocket', dmg: 26, cool: 1.2, sp: 13, r: .1, snd: 'boom', hitSnd: 'boom' }, make: b => { grip(b, 0x15171c); pipe(b, .06, .06, .5, 0x2c2f38, .08, -.1); for (const z of [.15, -.34]) ring(b, .064, .014, 0xff6a13, .08, z); b.add(new THREE.ConeGeometry(.045, .1, 12), 0xff6a13, { p: [0, .08, -.38], r: [-Math.PI / 2, 0, 0], j: 0 }); } },
  // ---- from the Gun Shop in the city, if you do the owner a favour (see heist.js) ----
  mini: { name: 'Banana Minigun', city: true, gun: { p: 'banana', dmg: 2.6, cool: .09, sp: 17, snd: 'pew' }, make: b => { grip(b); b.cyl(.075, .075, .16, 0x39435a, 0, .07, -.05, { ...n, r: RX, seg: 14 }); for (let i = 0; i < 6; i++) { const a = i * 1.047; b.cyl(.016, .016, .3, 0xf6cf1f, Math.cos(a) * .045, .07 + Math.sin(a) * .045, -.26, { ...n, r: RX, seg: 6 }); } ring(b, .06, .012, 0xf6cf1f, .07, -.38); b.add(T(.12, .035, 2), 0xf6cf1f, { p: [.06, .15, -.05], r: [0, Math.PI / 2, 0], j: 0 }); } },
  freeze: { name: 'Freeze Ray', city: true, gun: { p: 'ice', dmg: 9, cool: .4, sp: 18, r: .07, snd: 'ray', hitSnd: 'clang' }, make: b => { grip(b, 0x1a2433); pipe(b, .06, .045, .24, 0xe6f6ff, .07, -.08); b.sph(.055, 0x4fd0ff, 0, .15, -.04, { mat: 'glow', j: 0 }); for (let i = 0; i < 3; i++) ring(b, .055 - i * .008, .01, 0x4fd0ff, .07, -.12 - i * .07, { mat: 'glow' }); b.add(new THREE.OctahedronGeometry(.04), 0xbff0ff, { p: [0, .07, -.32], s: [1, 1, 2], mat: 'glow', j: 0 }); } },
  party: { name: 'Party Cannon', city: true, gun: { p: 'party', dmg: 24, cool: .95, sp: 15, r: .12, snd: 'boom', hitSnd: 'pop' }, make: b => { grip(b, 0x7d34c9); [0xff5c8a, 0xf6cf1f, 0x35c9ff, 0x7dff8a].forEach((c, i) => pipe(b, .06 + i * .012, .072 + i * .012, .1, c, .08, .02 - i * .1)); ring(b, .115, .014, 0xffffff, .08, -.33); for (let i = 0; i < 5; i++) ball(b, .02, [0xff5c8a, 0xffd23f, 0x35c9ff][i % 3], Math.cos(i * 1.26) * .06, .08 + Math.sin(i * 1.26) * .06, -.33); } },
  // ---- only the rivals have these ----
  records: { name: 'Flying Records', gun: { p: 'record', snd: 'throw' }, make: b => { b.cyl(.13, .13, .012, 0x15101c, 0, .02, -.12, { ...n, seg: 20 }); b.cyl(.045, .045, .016, 0xf056c0, 0, .02, -.12, { ...n, seg: 14 }); } },
  bone: { name: 'Dino Bone', club: { len: .62 }, make: b => { pipe(b, .03, .03, .5, 0xf1ead2, 0, -.25); for (const z of [.02, -.52]) for (const x of [-.035, .035]) ball(b, .05, 0xf1ead2, x, 0, z); } },
  looroll: { name: 'Loo Rolls', gun: { p: 'roll', snd: 'throw' }, make: b => { b.cyl(.075, .075, .11, 0xffffff, 0, .05, -.09, { ...n, r: [0, 0, Math.PI / 2], seg: 16 }); b.cyl(.03, .03, .114, 0xb9925a, 0, .05, -.09, { ...n, r: [0, 0, Math.PI / 2] }); b.box(.1, .12, .004, 0xffffff, 0, -.02, -.165, n); } },
  bats: { name: 'Bat Umbrella', gun: { p: 'bat', snd: 'whoosh' }, make: b => { pipe(b, .012, .012, .62, 0x5b2a1c, 0, -.2); b.add(new THREE.ConeGeometry(.09, .4, 8), 0x1b1622, { p: [0, 0, -.32], r: [Math.PI / 2, 0, 0], j: 0 }); b.add(T(.035, .01, 3.14), 0x5b2a1c, { p: [0, -.035, .11], r: [0, Math.PI / 2, Math.PI], j: 0 }); } },
  snow: { name: 'Snowballs', gun: { p: 'snow', snd: 'throw', hitSnd: 'splat' }, make: b => ball(b, .09, 0xffffff, 0, .05, -.09) },
  sword: { name: 'Banana Sword', club: { len: .72 }, make: b => { pipe(b, .018, .018, .14, 0x3a2a1c, 0, 0); b.box(.2, .03, .03, 0x7c8794, 0, 0, -.09, n); const c = new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(V(0, 0, -.1), V(0, -.09, -.42), V(0, .06, -.74)), 10, .038, 8); b.add(c, 0xf6cf1f, { j: 0 }); ball(b, .03, 0x5b4a1c, 0, .06, -.74); } },
  fire: { name: 'Fireballs', gun: { p: 'flame', snd: 'whoosh' }, make: b => { b.sph(.085, 0xff5a14, 0, .06, -.09, { mat: 'glow', j: .3 }); b.sph(.055, 0xffc21a, 0, .11, -.1, { mat: 'glow', j: 0 }); } },
};
function star(b, x, y, z, r) { for (const a of [0, Math.PI / 4]) b.box(.11, .007, .03, 0xc9d0dc, x, y, z, { ...n, r: [0, r + a, 0] }), b.box(.03, .007, .11, 0xc9d0dc, x, y, z, { ...n, r: [0, r + a, 0] }); }

// ---- things that fly. m = material, spin = tumbling speed, c = splash colours ----
const FLY = {
  drop: { m: 'glow', c: [0x35c9ff, 0xffffff], make: b => b.sph(.035, 0x4fd0ff, 0, 0, 0, { mat: 'glow', j: 0, s: [1, 1, 1.8] }) },
  coconut: { spin: 9, c: [0x5f3b1e, 0xffffff], make: b => ball(b, .06, 0x5f3b1e, 0, 0, 0) },
  banana: { spin: 16, c: [0xf6cf1f, 0xffffff], make: b => b.add(T(.08, .026, 2.4), 0xf6cf1f, { r: [0, Math.PI / 2, 0], j: 0 }) },
  pie: { spin: 3, c: [0xfff6e0, 0xd9a55a, 0xffffff], make: b => { b.cyl(.11, .085, .04, 0xd9a55a, 0, 0, 0, { ...n, r: [-Math.PI / 2, 0, 0], seg: 14 }); ball(b, .095, 0xfff6e0, 0, 0, -.02, { s: [1, 1, .5] }); } },
  glove: { c: [0xe02828, 0xffffff], make: b => { ball(b, .1, 0xe02828, 0, 0, 0); ball(b, .045, 0xe02828, -.09, .03, .03); b.cyl(.06, .06, .06, 0xffffff, 0, 0, .1, { ...n, r: RX }); } },
  bubble: { m: 'glow', c: [0x9fe4ff, 0xffffff, 0xf5b5ff], make: b => b.sph(.065, 0xa8e8ff, 0, 0, 0, { mat: 'glow', d: 2, j: .25 }) },
  football: { spin: 12, c: [0xffffff, 0x222222], make: b => { ball(b, .09, 0xffffff, 0, 0, 0); for (const p of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) ball(b, .035, 0x15171c, p[0] * .062, p[1] * .062, p[2] * .062); } },
  spark: { m: 'glow', spin: 10, c: [0xf5d142, 0xb57bff, 0xffffff], make: b => { b.add(new THREE.OctahedronGeometry(.08), 0xf5d142, { mat: 'glow', j: 0 }); for (let i = 0; i < 4; i++) b.add(new THREE.OctahedronGeometry(.028), 0xb57bff, { p: [Math.cos(i * 1.57) * .1, Math.sin(i * 1.57) * .1, .08], mat: 'glow', j: 0 }); } },
  star: { spin: 0, twirl: 25, c: [0xc9d0dc, 0xffffff], make: b => star(b, 0, 0, 0, 0) },
  coin: { spin: 14, c: [0xf5c02c, 0xffffff], make: b => b.cyl(.055, .055, .015, 0xf5c02c, 0, 0, 0, { ...n, seg: 16 }) },
  zapring: { m: 'glow', c: [0x7dff8a, 0xffffff], make: b => { b.add(T(.07, .016), 0x7dff8a, { mat: 'glow', j: 0 }); b.sph(.03, 0xffffff, 0, 0, 0, { mat: 'glow', j: 0 }); } },
  nut: { spin: 14, c: [0xaab4c0, 0xffd23f], make: b => b.add(new THREE.TorusGeometry(.045, .02, 4, 6), 0xaab4c0, { j: 0 }) },
  laser: { m: 'glow', c: [0xff2a2a, 0xffd23f], make: b => b.cyl(.018, .018, .4, 0xff3a3a, 0, 0, 0, { ...n, mat: 'glow', r: RX, seg: 6 }) },
  rocket: { trail: true, c: [0xff6a13, 0xffe14a, 0xffffff, 0x888888], n: 40, make: b => { pipe(b, .04, .04, .2, 0xd5dbe2, 0, 0); b.add(new THREE.ConeGeometry(.04, .09, 10), 0xff6a13, { p: [0, 0, -.145], r: [-Math.PI / 2, 0, 0], j: 0 }); for (const r of [0, Math.PI / 2]) b.box(.14, .01, .06, 0xff6a13, 0, 0, .08, { ...n, r: [0, 0, r] }); } },
  ice: { m: 'glow', spin: 8, c: [0xbff0ff, 0x4fd0ff, 0xffffff], n: 20, make: b => { b.add(new THREE.OctahedronGeometry(.09), 0x9fe8ff, { mat: 'glow', s: [.7, .7, 1.6], j: 0 }); } },
  party: { m: 'glow', spin: 9, trail: true, c: [0xff5c8a, 0xffd23f, 0x35c9ff, 0x7dff8a, 0xffffff], n: 60, make: b => { for (let i = 0; i < 8; i++) b.box(.09, .09, .02, [0xff5c8a, 0xffd23f, 0x35c9ff, 0x7dff8a][i % 4], Math.sin(i * 2.4) * .08, Math.cos(i * 1.7) * .08, Math.sin(i * 1.1) * .08, { ...n, mat: 'glow', r: [i, i * 2, 0] }); } },
  record: { twirl: 18, c: [0xf056c0, 0x15101c, 0xffd23f], make: b => { b.cyl(.13, .13, .012, 0x15101c, 0, 0, 0, { ...n, seg: 20 }); b.cyl(.045, .045, .016, 0xf056c0, 0, 0, 0, { ...n, seg: 14 }); } },
  roll: { spin: 11, c: [0xffffff], make: b => { b.cyl(.075, .075, .11, 0xffffff, 0, 0, 0, { ...n, r: [0, 0, Math.PI / 2], seg: 16 }); b.box(.1, .004, .3, 0xffffff, 0, .07, .15, n); } },
  bat: { flap: true, c: [0x1b1622, 0xc41e2a], make: b => { ball(b, .05, 0x2b2236, 0, 0, 0); for (const s of [-1, 1]) { b.box(.15, .012, .09, 0x1b1622, s * .11, .01, .01, { ...n, r: [0, s * .3, s * .25] }); b.sph(.011, 0xff3a1e, s * .02, .015, -.047, { j: 0 }); b.add(new THREE.ConeGeometry(.016, .04, 4), 0x2b2236, { p: [s * .025, .055, 0], j: 0 }); } } },
  snow: { spin: 6, c: [0xffffff, 0xd8ecff], n: 22, make: b => ball(b, .1, 0xffffff, 0, 0, 0) },
  flame: { m: 'glow', spin: 7, trail: true, c: [0xff5a14, 0xffc21a], n: 22, make: b => { b.sph(.1, 0xff5a14, 0, 0, 0, { mat: 'glow', j: .4 }); b.sph(.06, 0xffc21a, 0, .06, 0, { mat: 'glow', j: 0 }); } },
};
const made = {}, flyG = {};
export function weaponMesh(id) { if (!made[id]) { const g = new THREE.Group(), b = new Builder(g); WEAPONS[id].make(b); b.build(); made[id] = g; } return made[id].clone(); }
const flyGeo = k => { if (!flyG[k]) { const g = new THREE.Group(), b = new Builder(g); FLY[k].make(b); b.build(); flyG[k] = g.children[0].geometry; } return flyG[k]; };
const NZ = V(0, 0, -1), X = V(1, 0, 0), Y = V(0, 1, 0), tq = new THREE.Quaternion(), _a = V(), _b = V();
// how far a point is from the line between two others
export const segD = (p, a, b) => { _a.subVectors(b, a); const t = Math.min(1, Math.max(0, _b.subVectors(p, a).dot(_a) / (_a.lengthSq() || 1))); return _b.copy(a).addScaledVector(_a, t).distanceTo(p); };

// The weapon you hold: one you picked at the Weapon Hut, or the one that came with your outfit
G.weapon = () => { const s = G.save; return (s.weapon && WEAPONS[s.weapon] ? s.weapon : wearOf(s.outfit)?.weapon) || null; };
export const weaponTip = w => !w ? '' : w.gun && w.club ? 'Swing it, or pull the RIGHT trigger to shoot' : w.gun ? 'RIGHT trigger to shoot' : 'Swing it at your rival';

// ---------- shots in the air, yours and theirs ----------
const shots = [];
function launch(kind, o, d, g, foe) {
  let s = shots.find(q => !q.on); if (!s) { if (shots.length >= 24) return; s = { mesh: new THREE.Mesh(undefined, M.lit), p: V(), d: V(), q: new THREE.Quaternion() }; s.mesh.frustumCulled = false; G.scene.add(s.mesh); shots.push(s); }
  const k = FLY[kind]; Object.assign(s, { on: true, k, foe, dmg: g.dmg, sp: g.sp, r: g.r || .03, left: g.range || 30, snd: g.hitSnd, t: 0, puff: 0 }); s.p.copy(o); s.d.copy(d); s.q.setFromUnitVectors(NZ, d); s.mesh.geometry = flyGeo(kind); s.mesh.material = M[k.m || 'lit']; s.mesh.visible = true; s.mesh.position.copy(o); s.mesh.quaternion.copy(s.q);
}
const done = (s, big) => { s.on = false; s.mesh.visible = false; if (big && s.p.distanceTo(G.player.head) > .7) /* never right in your eyes */ burst(s.p, s.k.n || 12, s.k.c, 2.2, .5); };
export const rivalShot = (id, o, d, dmg, sp) => { const g = WEAPONS[id].gun; G.audio.play(g.snd); launch(g.p, o, d, { ...g, dmg, sp, r: .05, range: 20 }, true); };
export const clearShots = () => { for (const s of shots) if (s.on && s.foe) done(s); };

export function initWeapons() {
  const P = G.player, S = G.scene, r = P.hands[1]; let held = null, id = null, cool = 0, kick = 0; const wq = new THREE.Quaternion(), F = V(), O = V();
  P.tip = null; P.weaponAt = V();
  const muzzle = () => { F.copy(NZ).applyQuaternion(r.q); O.set(0, .06, -.3).applyQuaternion(r.q).add(r.pos); };
  const fire = (o, d) => { const g = WEAPONS[id].gun; cool = g.cool; kick = 1; launch(g.p, o, d, g, false); G.audio.play(g.snd); P.buzz(1, g.cool > .6 ? 1 : .6, g.cool > .6 ? 110 : 50); };
  const heroShoot = G.shoot; // computer players click: shoot at whatever is in the middle of the screen
  G.shoot = () => { const w = G.weapon(); if (w === 'blaster') return heroShoot(); if (cool > 0 || id !== w) return; muzzle(); const d = V(0, 0, -1).applyQuaternion(P.headQ).applyAxisAngle(Y, P.yaw), far = P.head.clone().addScaledVector(d, Math.max(2, castRay(P.head, d, 30))); fire(O.clone(), far.sub(O).normalize()); };
  G.updaters.push(dt => {
    const want = G.weapon(), w = want && WEAPONS[want]; if (want !== id) { if (held) S.remove(held); held = want && !w.own ? weaponMesh(want) : null; if (held) S.add(held); id = want; cool = .3; }
    cool -= dt; kick = Math.max(0, kick - dt * 7); P.tip = null;
    if (held) {
      held.visible = P.body.g.visible && r.active && P.mode !== 'slide' && P.mode !== 'car' && P.sz === 1;
      if (held.visible) {
        const c = w.club, t = P.punchT[1], tilt = c ? (P.vr ? .75 : .95 - .95 * (t > 0 ? Math.sin((1 - t / .28) * Math.PI) : 0)) : kick * .25; wq.copy(r.q).multiply(tq.setFromAxisAngle(X, tilt)); held.quaternion.copy(wq); held.position.copy(r.pos).add(F.set(0, 0, kick * .05).applyQuaternion(wq));
        if (c) P.tip = P.weaponAt.set(0, 0, -c.len).applyQuaternion(wq).add(r.pos);
        // in a robot suit the trigger flies you around, so its gun only works in the arena
        if (w.gun && P.vr && r.trig && !r.used && !r.aimB && cool <= 0 && !P.canFly) { muzzle(); fire(O.clone(), F.clone()); }
      }
    }
    for (const s of shots) if (s.on) {
      const L = s.sp * dt, k = s.k; s.t += dt; s.left -= L; let hit = false;
      if (s.foe) hit = G.fight.incoming(s, L); else hit = G.hitLine(s.p, s.d, s.dmg, L, s.r) < L - 1e-4;
      s.p.addScaledVector(s.d, L); if (s.p.y < (G.world === 'city' ? H0 : groundY(s.p.x, s.p.z)) + .03) hit = true;
      if (hit) { if (s.snd) G.audio.play(s.snd); done(s, true); continue; } if (s.left <= 0) { done(s); continue; }
      const m = s.mesh; m.position.copy(s.p); m.quaternion.copy(s.q); if (k.spin) m.quaternion.multiply(tq.setFromAxisAngle(X, -s.t * k.spin)); if (k.twirl) m.quaternion.multiply(tq.setFromAxisAngle(Y, s.t * k.twirl)); m.scale.set(1, k.flap ? 1 + Math.sin(s.t * 30) * .9 : 1, 1);
      if (k.trail && (s.puff -= dt) <= 0 && s.p.distanceTo(P.head) > 1.2) { s.puff = .04; burst(s.p, 1, k.c, .5, .3); }
    }
  });
}

// ---------- the Weapon Hut, beside the path to the arena ----------
export const HUT = { deg: 24, dist: 21 };
export function buildHut() {
  const Z = zone('hut', HUT.deg, HUT.dist), B = new Builder(Z), W = 5.2, D = 3, wood = 0x9c6b3f, dk = 0x6d4a2c;
  B.box(2 * W, .14, 2 * D, 0xb98a5a, 0, .03, 0, { j: .06 }); B.box(2 * W, 3.2, .25, wood, 0, 1.6, -D); for (const s of [-1, 1]) { B.box(.25, 3.2, 2 * D, wood, s * W, 1.6, 0); B.cyl(.14, .16, 3.4, dk, s * (W - .1), 1.7, D); }
  for (const [z, r] of [[1.75, .42], [-1.75, -.42]]) B.box(2 * W + 1.4, .22, 4, 0xc9a24a, 0, 3.95, z, { r: [r, 0, 0], j: .2 }); for (let i = -5; i <= 5; i++) B.box(.9, .1, .9, i % 2 ? 0xffffff : 0xc0392b, i * .95, 2.95, D + .55, { c: false, r: [.4, 0, 0] });
  put(Z, sign(6.4, 1.15, ['WEAPON HUT'], { px: 640, bg: '#7d2418', color: '#ffd23f', edge: '#ffd23f' }), 0, 3.95, D + .75); B.box(6.6, 1.35, .12, dk, 0, 3.95, D + .66, { c: false });
  const list = Object.entries(WEAPONS).filter(([, w]) => w.price), low = Math.min(...list.map(([, w]) => w.price)), labs = [], spin = [];
  put(Z, sign(1.9, .8, [`FROM £${low}`, { t: 'Use them in the arena!', s: .8, c: '#7dff8a' }], { px: 384, bg: '#2b1a10' }), -W - 1.2, 1.35, D + .3, .15); B.cyl(.05, .05, 1.1, dk, -W - 1.2, .55, D + .25);
  const refresh = () => { for (const f of labs) f(); };
  list.forEach(([id, w], i) => {
    const back = i < 4, s = i % 2 ? 1 : -1, x = back ? [-3.3, -1.1, 1.1, 3.3][i] : s * (W - .75), z = back ? -D + .8 : i < 6 ? -.2 : 1.9, ry = back ? 0 : -s * Math.PI / 2, fx = back ? 0 : -s, fz = back ? 1 : 0;
    B.box(back ? 1.3 : .8, .9, back ? .8 : 1.3, dk, x, .5, z); B.box(back ? 1.4 : .9, .08, back ? .9 : 1.4, 0xf6cf1f, x, .98, z, { c: false });
    const m = weaponMesh(id), h = new THREE.Group(); h.position.set(x, 1.4, z); m.scale.setScalar(1.7); m.position.z = w.club ? .45 : .2; m.rotation.x = 0; h.add(m); h.rotation.y = ry + 1.57; Z.add(h); spin.push(h);
    const lab = put(Z, sign(1.45, .62, ['...'], { px: 320 }), x - fx * (back ? 0 : .28), 2.25, z - fz * .28, ry);
    labs.push(() => { const v = G.save, own = v.owned.includes('w-' + id), on = v.weapon === id; lab.set([{ t: w.name, s: 1.1 }, on ? { t: 'IN YOUR HAND', c: '#7dff8a' } : own ? { t: 'OWNED - tap to use', c: '#9fe4ff' } : { t: `£${w.price}`, c: '#ffd23f', s: 1.2 }, { t: w.club ? 'SWING IT' : 'SHOOTS', s: .75, c: '#ff9f43' }], on ? '#174a22' : '#2b1a10'); });
    button(Z, B, x + fx * .85, z + fz * .85, 0x35c759, () => {
      const v = G.save, key = 'w-' + id;
      if (v.weapon === id) { v.weapon = null; G.toast(`Put away: ${w.name}`); }
      else { if (!v.owned.includes(key)) { if (!G.pay(w.price, w.name)) return; v.owned.push(key); G.audio.play('win'); burst(V(x, 1.5, z).applyMatrix4(Z.matrixWorld), 40, [0xffd23f, 0xff5c8a, 0x5ad1ff], 3, 1); } v.weapon = id; G.toast(`You have the ${w.name}!\n${weaponTip(w)}`, 5); }
      G.store(); refresh();
    }, { y: .1 });
  });
  // the shopkeeper on his crate
  const k = frozen(0xd98a3d, wearOf('pirate'), true, 1.5); k.rotateY(Math.PI); k.translate(W + 1.3, .9, D - .3); B.raw(k); B.box(1.1, .9, 1.1, wood, W + 1.3, .45, D - .3); B.build();
  refresh(); G.refreshHut = refresh; G.updaters.push(dt => { if (Z.visible && G.player.head.distanceTo(Z.position) < 22) for (const h of spin) h.rotation.y += dt * .8; });
}
