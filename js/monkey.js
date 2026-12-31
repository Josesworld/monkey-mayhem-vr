// Monkeys: the player's arms, the fighters, the shop dummies and the crowd are all made here.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { V, M, paint } from './core.js';

export const COLORS = [
  ['brown', 'Classic Brown', 0x7a4a25], ['red', 'Lava Red', 0xd42a24], ['orange', 'Tango Orange', 0xf47b16], ['yellow', 'Banana Yellow', 0xf6cf1f],
  ['green', 'Jungle Green', 0x2fa336], ['teal', 'Lagoon Teal', 0x14b8a8], ['blue', 'Ocean Blue', 0x2262e0], ['purple', 'Plum Purple', 0x7d34c9],
  ['pink', 'Bubblegum Pink', 0xf56bb4], ['white', 'Snow White', 0xeeeeee], ['black', 'Midnight Black', 0x26262b],
];
export const furOf = id => (COLORS.find(c => c[0] === id) || COLORS[0])[2];
export const COLOR_PRICE = 10;

const P = (l, geo, color, p = [0, 0, 0], s = 1, r = [0, 0, 0], jitter = 0) => {
  const g = paint(geo, color, { flat: false, jitter }); const S = Array.isArray(s) ? s : [s, s, s];
  g.applyMatrix4(new THREE.Matrix4().compose(V(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r, 'YXZ')), V(...S))); l.push(g);
};
const S = (r, d = 14) => new THREE.SphereGeometry(r, d, Math.round(d * .7)), B = (x, y, z) => new THREE.BoxGeometry(x, y, z), C = (a, b, h, n = 14) => new THREE.CylinderGeometry(a, b, h, n), T = (r, t) => new THREE.TorusGeometry(r, t, 8, 20);

// Outfits. weapon = which one it comes with (see weapons.js). -z is forwards, head is a ball of about .17 at 0,0,0; tummy is at 0,-.33,.02
export const OUTFITS = [
  { id: 'footy', weapon: 'footy', name: 'Footballer', price: 25, arm: 0xd01f2b, body: 0xd01f2b, head: l => P(l, T(.165, .018), 0xffffff, [0, .07, 0], 1, [Math.PI / 2, 0, 0]), torso: l => { P(l, B(.05, .2, .02), 0xffffff, [0, -.3, .165]); P(l, T(.1, .02), 0xffffff, [0, -.15, 0], 1, [Math.PI / 2, 0, 0]); } },
  { id: 'chef', weapon: 'pan', name: 'Banana Chef', price: 30, arm: 0xf4f4f4, body: 0xf4f4f4, head: l => { P(l, C(.13, .12, .12), 0xffffff, [0, .2, .02]); P(l, S(.16), 0xffffff, [0, .3, .02], [1, .6, 1]); }, torso: l => { for (let i = 0; i < 3; i++) P(l, S(.014, 8), 0x222222, [.04, -.22 - i * .08, -.15 - (i ? .012 : 0)]); P(l, C(.1, .13, .05), 0xe33a2e, [0, -.16, 0]); } },
  { id: 'pirate', weapon: 'cannon', name: 'Pirate', price: 40, arm: 0xf0ead8, body: 0x9c1f2a, head: l => { P(l, C(.15, .19, .12), 0x1c1a22, [0, .18, .01]); P(l, B(.46, .09, .06), 0x1c1a22, [0, .17, -.12]); P(l, B(.46, .02, .07), 0xe8bb3a, [0, .22, -.12]); P(l, S(.03, 8), 0xffffff, [0, .185, -.155]); P(l, S(.047, 10), 0x111111, [.062, .035, -.15], [1, 1, .5]); }, torso: l => { P(l, B(.07, .36, .02), 0xf0ead8, [0, -.32, -.15]); P(l, C(.2, .2, .04), 0x2b2017, [0, -.42, .02]); P(l, B(.06, .06, .03), 0xe8bb3a, [0, -.42, -.18]); } },
  { id: 'wizard', weapon: 'wand', name: 'Wizard', price: 50, arm: 0x3b2a9e, body: 0x3b2a9e, head: l => { P(l, C(.27, .27, .02, 20), 0x3b2a9e, [0, .12, .01]); P(l, new THREE.ConeGeometry(.16, .42, 16), 0x3b2a9e, [0, .33, .02], 1, [.12, 0, 0]); P(l, T(.158, .018), 0xf5d142, [0, .15, .01], 1, [Math.PI / 2, 0, 0]); for (const [x, y] of [[.05, .25], [-.06, .3], [.01, .38]]) P(l, new THREE.OctahedronGeometry(.025), 0xf5d142, [x, y, -.12 + (y - .2) * .45]); P(l, new THREE.ConeGeometry(.09, .22, 10), 0xe8e8ee, [0, -.2, -.13], [1, 1, .5], [Math.PI, 0, 0]); } },
  { id: 'hero', weapon: 'blaster', name: 'Super Ape', price: 60, perk: 'Beams + blaster!', arm: 0x1e55d8, body: 0x1e55d8, hand: 0xe02828, head: l => { P(l, S(.176), 0xe02828, [0, .045, .02], [1, .72, .95]); P(l, B(.3, .06, .02), 0xe02828, [0, .035, -.155]); for (const x of [-.06, .06]) P(l, S(.03, 10), 0xffffff, [x, .035, -.16], [1, 1, .5]); }, torso: l => { P(l, new THREE.OctahedronGeometry(.075), 0xf6cf1f, [0, -.25, -.15], [1, 1, .3]); P(l, C(.14, .27, .5, 12), 0xe02828, [0, -.38, .17], [1, 1, .16], [.14, 0, 0]); } },
  { id: 'ninja', weapon: 'stars', name: 'Shadow Ninja', price: 75, arm: 0x1d1d26, body: 0x1d1d26, hand: 0x1d1d26, head: l => { P(l, S(.178), 0x1d1d26, [0, .06, .015], [1, .72, .98]); P(l, S(.15), 0x1d1d26, [0, -.075, -.045], [1, .7, .95]); P(l, T(.17, .02), 0xd42a24, [0, .09, .01], 1, [Math.PI / 2, 0, 0]); P(l, B(.03, .2, .01), 0xd42a24, [.03, 0, .2], 1, [.3, 0, .2]); P(l, B(.03, .16, .01), 0xd42a24, [-.02, .02, .2], 1, [.3, 0, -.2]); }, torso: l => { P(l, C(.2, .2, .05), 0xd42a24, [0, -.42, .02]); P(l, B(.03, .55, .03), 0xb9c2cc, [.05, -.2, .2], 1, [0, 0, .7]); } },
  { id: 'king', weapon: 'sceptre', name: 'Jungle King', price: 120, arm: 0x8a1230, body: 0x8a1230, head: l => { P(l, C(.15, .14, .07, 16), 0xf5c02c, [0, .17, .01]); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283; P(l, new THREE.ConeGeometry(.032, .1, 6), 0xf5c02c, [Math.sin(a) * .135, .24, .01 + Math.cos(a) * .135]); P(l, S(.018, 8), i % 2 ? 0xe02828 : 0x26a5ff, [Math.sin(a) * .148, .17, .01 + Math.cos(a) * .148]); } }, torso: l => { P(l, T(.13, .055), 0xf7f2ea, [0, -.17, .01], [1.15, 1, 1], [Math.PI / 2, 0, 0]); P(l, C(.15, .3, .5, 12), 0x8a1230, [0, -.38, .15], [1, 1, .2], [.12, 0, 0]); P(l, S(.045, 10), 0xf5c02c, [0, -.24, -.16]); } },
  { id: 'astro', weapon: 'ray', name: 'Astronaut', price: 150, arm: 0xf2f4f8, body: 0xf2f4f8, hand: 0xd8dde6, head: l => { P(l, S(.215, 18), 0xf2f4f8, [0, .01, .06], [1, 1, .9]); P(l, T(.17, .025), 0xff8a1e, [0, .01, -.07]); for (const x of [-.21, .21]) P(l, C(.05, .05, .04), 0xff8a1e, [x, .01, .03], 1, [0, 0, Math.PI / 2]); }, torso: l => { P(l, B(.26, .32, .13), 0xc9d0dc, [0, -.3, .2]); P(l, B(.15, .1, .04), 0x39435a, [0, -.28, -.15]); P(l, S(.014, 8), 0xff3030, [-.04, -.28, -.175]); P(l, S(.014, 8), 0x35e05a, [0, -.28, -.175]); P(l, S(.014, 8), 0x3aa0ff, [.04, -.28, -.175]); } },
];
const botHead = (main, trim, eye, extra) => l => {
  P(l, B(.31, .27, .29), main, [0, .015, 0]); P(l, B(.27, .09, .02), 0x15171c, [0, .045, -.15]); for (const x of [-.065, .065]) P(l, B(.07, .04, .02), eye, [x, .045, -.158]);
  P(l, B(.2, .08, .06), trim, [0, -.085, -.15]); for (let i = -2; i < 3; i++) P(l, B(.012, .06, .01), 0x15171c, [i * .035, -.085, -.182]); for (const x of [-.175, .175]) P(l, C(.05, .05, .05), trim, [x, .02, 0], 1, [0, 0, Math.PI / 2]); extra(l);
};
const botBody = (main, trim, core) => l => { P(l, B(.4, .3, .27), main, [0, -.28, .01]); P(l, B(.27, .16, .22), trim, [0, -.49, .02]); P(l, C(.065, .065, .03, 18), core, [0, -.27, -.14], 1, [Math.PI / 2, 0, 0]); P(l, T(.075, .015), trim, [0, -.27, -.145]); for (const x of [-.22, .22]) P(l, S(.09), trim, [x, -.17, 0]); };
export const ROBOTS = [
  { id: 'tin', weapon: 'bolt', robot: true, name: 'Tin Bot', price: 200, power: 1.25, armour: .9, perk: 'FLIES! Punch +25%', arm: 0xaab4c0, hand: 0x7c8794, head: botHead(0xaab4c0, 0x7c8794, 0x35e05a, l => { P(l, C(.008, .008, .16), 0x7c8794, [0, .22, 0]); P(l, S(.03, 10), 0xff3030, [0, .31, 0]); }), torso: botBody(0xaab4c0, 0x7c8794, 0x35e05a) },
  { id: 'laser', weapon: 'laser', robot: true, name: 'Laser Bot', price: 300, power: 1.5, armour: .8, perk: 'FLIES! Punch +50%', arm: 0x2a62d8, hand: 0x1a2433, head: botHead(0x2a62d8, 0x1a2433, 0xff2a2a, l => { P(l, B(.04, .06, .3), 0xff2a2a, [0, .17, 0]); }), torso: botBody(0x2a62d8, 0x1a2433, 0xff2a2a) },
  { id: 'gold', weapon: 'coins', robot: true, name: 'Gold Bot', price: 400, power: 1.75, armour: .7, perk: 'FLIES! Punch +75%', arm: 0xf0b323, hand: 0xa8701a, head: botHead(0xf0b323, 0xa8701a, 0x37e6ff, l => { for (const x of [-.1, 0, .1]) P(l, new THREE.ConeGeometry(.035, .12, 4), 0xffdf6b, [x, .2, 0]); }), torso: botBody(0xf0b323, 0xa8701a, 0x37e6ff) },
  { id: 'mecha', weapon: 'rocket', robot: true, name: 'Mecha Ape 5000', price: 600, power: 2, armour: .5, perk: 'FLIES! Punch x2, armour x2', arm: 0x2c2f38, hand: 0xff6a13, head: botHead(0x2c2f38, 0xff6a13, 0xffe14a, l => { for (const x of [-1, 1]) P(l, new THREE.ConeGeometry(.035, .2, 8), 0xff6a13, [x * .15, .2, 0], 1, [0, 0, -x * .5]); }), torso: l => { botBody(0x2c2f38, 0xff6a13, 0xffe14a)(l); for (const x of [-.1, .1]) P(l, C(.05, .07, .3), 0xff6a13, [x, -.28, .2]); } },
];
export const WEAR = [...OUTFITS, ...ROBOTS];
// Costumes only the arena rivals wear (not for sale)
const RX = [Math.PI / 2, 0, 0];
// tougher police, for when you keep robbing the bank
const riot = (id, c, trim, eye, badge) => ({ id, arm: c, body: c, hand: trim, head: l => { P(l, S(.2), c, [0, .06, .03], [1, 1.02, 1]); P(l, B(.29, .1, .06), eye, [0, .045, -.155]); P(l, B(.05, .06, .3), trim, [0, .25, .02]); }, torso: l => { P(l, B(.32, .3, .12), trim, [0, -.3, -.11]); P(l, B(.2, .07, .03), badge, [0, -.24, -.18]); P(l, C(.21, .21, .06), 0x101010, [0, -.43, .02]); for (const x of [-.2, .2]) P(l, S(.085), trim, [x, -.17, 0]); } });
export const RIVAL_WEAR = [
  riot('swat', 0x1b2027, 0x39435a, 0x5ad1ff, 0xffffff), riot('robocop', 0xaab4c0, 0x5f6b7a, 0xff2a2a, 0xf5c02c),
  { id: 'cop', arm: 0x1d3f9a, body: 0x1d3f9a, head: l => { P(l, C(.17, .175, .07), 0x15234f, [0, .15, .015]); P(l, C(.225, .17, .09), 0x1d3f9a, [0, .225, .015]); P(l, B(.22, .02, .12), 0x101010, [0, .125, -.17], 1, [.25, 0, 0]); P(l, new THREE.OctahedronGeometry(.045), 0xf5c02c, [0, .19, -.19], [1, 1.2, .4]); }, torso: l => { P(l, new THREE.OctahedronGeometry(.05), 0xf5c02c, [.08, -.25, -.155], [1, 1.2, .4]); P(l, C(.2, .2, .05), 0x101010, [0, -.42, .02]); P(l, B(.07, .06, .03), 0xf5c02c, [0, -.42, -.18]); P(l, B(.04, .16, .02), 0x101010, [0, -.24, -.155]); } },
  { id: 'disco', arm: 0xf056c0, body: 0xf056c0, head: l => { P(l, new THREE.IcosahedronGeometry(.23, 2), 0x2b1a4a, [0, .13, .06], [1.1, .95, .9]); for (const x of [-.062, .062]) P(l, B(.1, .065, .02), 0xffd23f, [x, .042, -.195]); P(l, B(.04, .014, .02), 0xffd23f, [0, .055, -.195]); }, torso: l => { P(l, T(.1, .014), 0xffd23f, [0, -.2, -.085], [1, 1.2, 1], [.35, 0, 0]); P(l, C(.045, .045, .02), 0xffd23f, [0, -.32, -.165], 1, RX); P(l, C(.2, .2, .05), 0xffffff, [0, -.43, .02]); } },
  { id: 'dino', arm: 0x3fae4a, body: 0x3fae4a, hand: 0x2c7d36, head: l => { P(l, S(.2), 0x3fae4a, [0, .06, .05], [1, .95, .85]); P(l, B(.27, .08, .2), 0x3fae4a, [0, .185, -.13]); for (let i = -2; i < 3; i++) P(l, new THREE.ConeGeometry(.018, .05, 5), 0xffffff, [i * .055, .125, -.215], 1, [Math.PI, 0, 0]); for (const x of [-.1, .1]) { P(l, S(.045, 10), 0xffffff, [x, .245, -.08]); P(l, S(.024, 8), 0x120b08, [x, .25, -.118]); } for (let i = 0; i < 3; i++) P(l, new THREE.ConeGeometry(.05, .12, 5), 0xff8a1e, [0, .27 - i * .09, .08 + i * .08], [.5, 1, 1], [.4 + i * .5, 0, 0]); }, torso: l => { P(l, S(.14), 0xd9ec8f, [0, -.35, -.055], [1, 1.25, .8]); for (let i = 0; i < 3; i++) P(l, new THREE.ConeGeometry(.05, .12, 5), 0xff8a1e, [0, -.2 - i * .12, .2], [.5, 1, 1], [1.5, 0, 0]); P(l, new THREE.ConeGeometry(.09, .4, 8), 0x3fae4a, [0, -.48, .32], 1, [1.9, 0, 0]); } },
  { id: 'mummy', arm: 0xe6dcc0, body: 0xe6dcc0, hand: 0xe6dcc0, head: l => { P(l, S(.18), 0xe6dcc0, [0, .1, .015], [1, .62, 1]); P(l, S(.155), 0xe6dcc0, [0, -.075, -.05], [1, .72, .98]); for (const [y, r] of [[.1, .172], [.15, .14], [-.05, .165]]) P(l, T(r, .012), 0xb9ab84, [0, y, y < 0 ? -.03 : .01], 1, [Math.PI / 2 + .15, 0, 0]); P(l, B(.035, .24, .01), 0xe6dcc0, [.09, -.05, .19], 1, [.3, 0, .25]); }, torso: l => { for (let i = 0; i < 5; i++) P(l, T([.16, .19, .2, .19, .15][i], .012), 0xb9ab84, [0, -.18 - i * .075, .02], [1.03, .88, 1], [Math.PI / 2 + (i % 2 ? .18 : -.18), 0, 0]); } },
  { id: 'vampire', arm: 0x1b1622, body: 0x1b1622, head: l => { P(l, S(.176), 0x15101c, [0, .06, .03], [1, .8, .95]); P(l, new THREE.ConeGeometry(.05, .1, 4), 0x15101c, [0, .125, -.13], [1, 1, .5], [Math.PI + .3, 0, 0]); for (const x of [-.032, .032]) P(l, new THREE.ConeGeometry(.012, .05, 6), 0xffffff, [x, -.12, -.207], 1, [Math.PI, 0, 0]); }, torso: l => { P(l, B(.13, .24, .02), 0xffffff, [0, -.28, -.14]); P(l, B(.1, .04, .03), 0xc41e2a, [0, -.18, -.15]); P(l, C(.15, .33, .56, 12), 0xa3121f, [0, -.38, .17], [1, 1, .18], [.14, 0, 0]); for (const x of [-1, 1]) P(l, new THREE.ConeGeometry(.1, .26, 4), 0xa3121f, [x * .15, -.07, .1], [1, 1, .3], [0, 0, -x * .35]); } },
  { id: 'lucha', arm: 0x7a4a25, hand: 0xf6cf1f, head: l => { P(l, S(.18), 0x12a7a0, [0, .03, .025], [1, 1, .95]); for (const x of [-1, 1]) { P(l, T(.05, .014), 0xf6cf1f, [x * .06, .042, -.165], [1, 1.1, 1], [0, 0, 0]); P(l, new THREE.ConeGeometry(.03, .14, 5), 0xf6cf1f, [x * .09, .17, -.07], [1, 1, .5], [-.35, 0, -x * .5]); } P(l, B(.03, .1, .02), 0xf6cf1f, [0, .14, -.135], 1, [-.5, 0, 0]); }, torso: l => { P(l, C(.205, .205, .09), 0x2b2017, [0, -.42, .02]); P(l, C(.085, .085, .03, 18), 0xf6cf1f, [0, -.42, -.18], 1, RX); P(l, new THREE.OctahedronGeometry(.04), 0xe02828, [0, -.42, -.2], [1, 1, .5]); } },
  { id: 'alien', arm: 0x6f43d6, body: 0x6f43d6, hand: 0x9dff57, head: l => { for (const x of [-.09, .09]) { P(l, C(.009, .009, .2, 6), 0x9dff57, [x, .24, 0], 1, [0, 0, -x * 3]); P(l, S(.036, 10), 0xff5cf0, [x * 1.3, .345, 0]); } P(l, S(.062, 14), 0xffffff, [0, .135, -.13]); P(l, S(.034, 10), 0x7b1fd6, [0, .14, -.178]); P(l, S(.017, 8), 0x000000, [0, .142, -.206]); }, torso: l => { P(l, T(.14, .03), 0x9dff57, [0, -.15, .01], 1, RX); P(l, new THREE.OctahedronGeometry(.07), 0x9dff57, [0, -.3, -.15], [1, 1.3, .3]); } },
  { id: 'knight', arm: 0xb9c2cc, body: 0xb9c2cc, hand: 0x7c8794, head: l => { P(l, C(.19, .19, .2, 16), 0xb9c2cc, [0, .11, .035]); P(l, S(.19), 0xb9c2cc, [0, .2, .035], [1, .5, 1]); P(l, B(.3, .06, .05), 0x7c8794, [0, .13, -.16]); P(l, B(.03, .17, .03), 0x7c8794, [0, .06, -.2]); for (const x of [-1, 1]) P(l, B(.04, .24, .16), 0xb9c2cc, [x * .185, -.03, -.03]); P(l, T(.13, .035), 0xf6cf1f, [0, .27, .05], [1, 1, 1], [0, Math.PI / 2, 0]); }, torso: l => { P(l, B(.26, .32, .02), 0xc0392b, [0, -.33, -.15]); P(l, new THREE.TorusGeometry(.07, .025, 8, 12, 2.6), 0xf6cf1f, [0, -.29, -.17], 1, [0, 0, Math.PI + .27]); for (const x of [-.2, .2]) P(l, S(.09), 0x7c8794, [x, -.17, 0]); } },
  { id: 'lava', arm: 0x3a2622, body: 0x3a2622, hand: 0xff5a14, head: l => { P(l, C(.08, .17, .16, 9), 0x3a2622, [0, .2, .02]); P(l, C(.07, .07, .02, 9), 0xffc21a, [0, .285, .02]); for (let i = 0; i < 5; i++) { const a = i * 1.257; P(l, new THREE.ConeGeometry(.032, .16, 5), i % 2 ? 0xffc21a : 0xff5a14, [Math.sin(a) * .035, .34, .02 + Math.cos(a) * .035], 1, [Math.cos(a) * .3, 0, -Math.sin(a) * .3]); P(l, B(.022, .12, .02), 0xff5a14, [Math.sin(a) * .13, .2, .02 + Math.cos(a) * .13], 1, [0, a, 0]); } }, torso: l => { for (const [x, y, r] of [[-.06, -.25, .6], [.05, -.31, -.7], [-.03, -.39, .5], [.07, -.44, -.4]]) P(l, B(.024, .14, .03), 0xff5a14, [x, y, -.145], 1, [0, 0, r]); for (const x of [-.2, .2]) P(l, new THREE.DodecahedronGeometry(.1), 0x3a2622, [x, -.17, 0]); } },
];
export const wearOf = id => WEAR.find(w => w.id === id) || RIVAL_WEAR.find(w => w.id === id) || null;

// The seven moving pieces of a monkey
export function parts(fur, wear) {
  const face = 0xe0a878, w = wear || {}, h = [], t = [], u = [], f = [], c = new THREE.Color(fur), lum = c.r + c.g + c.b, brow = lum < .15 ? 0x111114 : c.clone().multiplyScalar(.6).getHex();
  if (!w.robot) {
    P(h, S(.17, 18), fur, [0, .01, 0], [1, 1, .98]); for (const x of [-.055, .055]) P(h, S(.075, 14), face, [x, .035, -.105], [.95, 1.05, .8]);
    P(h, S(.1, 14), face, [0, -.062, -.125], [1.12, .78, .85]); P(h, S(.05, 10), 0x5b2a1c, [0, -.092, -.19], [1.2, .28, .5]); for (const x of [-.02, .02]) P(h, S(.011, 8), 0x40210f, [x, -.032, -.208]);
    for (const x of [-1, 1]) { P(h, S(.066, 12), fur, [x * .178, .02, .01], [.55, 1, 1]); P(h, S(.045, 10), face, [x * .195, .02, -.008], [.5, 1, 1]); P(h, S(.038, 12), 0xffffff, [x * .058, .042, -.158], [1, 1.15, .6]); P(h, S(.02, 10), 0x120b08, [x * .054, .04, -.18], [1, 1.1, .6]); P(h, S(.03, 8), brow, [x * .06, .1, -.15], [1.4, .35, .6], [0, 0, -x * .18]); }
    P(h, new THREE.ConeGeometry(.03, .09, 6), fur, [0, .19, -.02], 1, [-.4, 0, 0]);
    P(t, S(.19, 16), w.body ?? fur, [0, -.32, .02], [1.05, 1.3, .86]); if (w.body === undefined) P(t, S(.14, 14), face, [0, -.35, -.055], [1, 1.25, .8]); P(t, S(.1, 10), w.body ?? fur, [0, -.13, .01]);
  }
  w.head?.(h); w.torso?.(t);
  const ac = w.arm ?? fur, hc = w.robot ? w.hand : (w.hand ?? face), bk = w.hand ?? fur;
  const limb = (l, r0, r1) => { const g = C(r1, r0, 1, 10); g.rotateX(Math.PI / 2); g.translate(0, 0, .5); P(l, g, ac); P(l, S(1, 10), ac, [0, 0, 0], [r0, r0, r0 / .33]); if (w.robot) for (const z of [.3, .7]) P(l, C(r0 * 1.12, r0 * 1.12, .1, 10), w.hand, [0, 0, z], 1, [Math.PI / 2, 0, 0]); };
  limb(u, .055, .046); limb(f, .05, .042); P(f, S(1, 10), w.hand ?? ac, [0, 0, 1], [.043, .043, .13]);
  const hand = s => { // s=1 right hand; palm faces the floor, fingers point forwards
    const l = []; P(l, S(.05, 12), bk, [0, .006, .01], [1, .62, 1.15]); P(l, S(.045, 12), hc, [0, -.008, .004], [1, .55, 1.1]);
    for (let i = 0; i < 4; i++) { const x = (i - 1.5) * .024; P(l, S(.0145, 8), bk, [x, .004, -.058], [1, 1, 1.9]); P(l, S(.0135, 8), hc, [x, -.013, -.09], [1, 1, 1.6], [-.6, 0, 0]); }
    P(l, S(.015, 8), hc, [-s * .052, -.01, -.022], [1, 1, 2], [0, s * .6, 0]); return mergeGeometries(l);
  };
  return { head: mergeGeometries(h), torso: mergeGeometries(t), upper: mergeGeometries(u), fore: mergeGeometries(f), handL: hand(-1), handR: hand(1) };
}

const Z = V(0, 0, 1), _d = V(), _e = V(), _h = V(), _f = V();
const bone = (m, a, b, s) => { _d.subVectors(b, a); const L = _d.length() || 1e-4; m.position.copy(a); m.quaternion.setFromUnitVectors(Z, _d.divideScalar(L)); m.scale.set(s, s, L); };
// Works out the elbow, then places upper arm and forearm
export function placeArm(up, fo, sh, ha, side, yaw, s = 1) {
  const L = .33 * s; _h.subVectors(ha, sh); const D = Math.max(_h.length(), .01), half = D / 2, off = Math.sqrt(Math.max(0, Math.max(L, half) ** 2 - half * half)); _h.divideScalar(D);
  _e.set(Math.cos(yaw) * side * .8 + Math.sin(yaw) * .5, -.55, -Math.sin(yaw) * side * .8 + Math.cos(yaw) * .5); _e.addScaledVector(_h, -_e.dot(_h)).normalize();
  _e.multiplyScalar(off).addScaledVector(_h, half).add(sh); _f.copy(_e); bone(up, sh, _f, s); bone(fo, _f, ha, s);
}
export class Monkey {
  constructor(parent, fur, wear, { s = 1, first = false } = {}) {
    this.s = s; this.first = first; this.g = new THREE.Group(); parent.add(this.g); const mk = () => { const m = new THREE.Mesh(undefined, M.lit); m.frustumCulled = !first; this.g.add(m); return m; };
    this.head = mk(); this.torso = mk(); this.arm = [0, 1].map(() => ({ up: mk(), fo: mk(), ha: mk() })); if (first) this.head.visible = this.torso.visible = false; this.look(fur, wear);
  }
  look(fur, wear) {
    if (this.p) for (const k in this.p) this.p[k].dispose(); const p = this.p = parts(fur, wear), m = wear?.robot ? M.metal : M.lit;
    this.head.geometry = p.head; this.torso.geometry = p.torso; this.arm.forEach((a, i) => { a.up.geometry = p.upper; a.fo.geometry = p.fore; a.ha.geometry = i ? p.handR : p.handL; }); this.g.children.forEach(c => { c.material = m; });
  }
  // head position + rotation, hand positions + rotations (0 = left, 1 = right)
  pose(hp, hq, hands, qs, yaw, tilt = 0) {
    const s = this.s; this.head.position.copy(hp); this.head.quaternion.copy(hq); this.head.scale.setScalar(s);
    this.torso.position.copy(hp); this.torso.rotation.set(tilt, yaw, 0, 'YXZ'); this.torso.scale.setScalar(s);
    for (let i = 0; i < 2; i++) { const a = this.arm[i], sd = i ? 1 : -1, sh = V(Math.cos(yaw) * sd * .17 * s, -.2 * s, -Math.sin(yaw) * sd * .17 * s).add(hp); placeArm(a.up, a.fo, sh, hands[i], sd, yaw, s); a.ha.position.copy(hands[i]); a.ha.quaternion.copy(qs[i]); a.ha.scale.setScalar(s); }
  }
}
// One frozen monkey as plain geometry, for shop dummies and statues
export function frozen(fur, wear, handsUp = false, s = 1) {
  const t = new THREE.Group(), m = new Monkey(t, fur, wear, { s }), h = V(0, .62 * s, 0), q = new THREE.Quaternion(), hq = new THREE.Quaternion().setFromEuler(new THREE.Euler(handsUp ? 1.3 : -.2, 0, 0));
  m.pose(h, q, handsUp ? [V(-.42 * s, 1.0 * s, -.1 * s), V(.42 * s, 1.0 * s, -.1 * s)] : [V(-.33 * s, .06 * s, -.16 * s), V(.33 * s, .06 * s, -.16 * s)], [hq, hq], 0); t.updateMatrixWorld(true);
  return mergeGeometries(m.g.children.map(c => c.geometry.clone().applyMatrix4(c.matrixWorld)));
}
