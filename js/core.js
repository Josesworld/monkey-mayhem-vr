// Shared toolbox: geometry builder, collisions, buttons, signs, saved game.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { MeshBVH } from 'three-mesh-bvh';

export const H0 = 1.2;              // height of the flat ground where attractions stand
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
let seed = 7;
export const rnd = (a = 1, b) => { seed = (seed * 16807) % 2147483647; const r = seed / 2147483647; return b === undefined ? r * a : a + r * (b - a); };

// ---------- the game state everything shares ----------
const SAVE = 'monkey-mayhem-save-v1';
const fresh = () => ({ money: 50, owned: ['brown'], color: 'brown', outfit: null, wins: 0, losses: 0 });
export const G = {
  save: fresh(), scene: null, player: null, audio: null, zones: {}, time: 0, updaters: [], mode: 'day',
  load() { try { const s = JSON.parse(localStorage.getItem(SAVE)); if (s && typeof s.money === 'number') this.save = { ...fresh(), ...s }; } catch (e) { /* storage off */ } },
  store() { try { localStorage.setItem(SAVE, JSON.stringify(this.save)); } catch (e) { /* storage off */ } this.onMoney?.(); },
  reset() { this.save = fresh(); this.store(); },
  pay(n, what) {
    if (this.save.money < n) { this.audio.play('nope'); this.toast(`You need £${n}` + (what ? ` for ${what}` : '') + `\nWin a fight to earn £100!`); return false; }
    this.save.money -= n; this.store(); this.audio.play('coin'); return true;
  },
  earn(n) { this.save.money += n; this.store(); this.audio.play('coin'); },
  ropes: [], // things to climb quickly: { x, z, y1 top, k speed, on }
  toast() {}, fadeTo(cb) { cb(); }, onMoney: null,
};

// ---------- materials (one shared set keeps the headset fast) ----------
export const M = {
  lit: new THREE.MeshLambertMaterial({ vertexColors: true }),
  lit2: new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }),
  metal: new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 70, specular: 0x999999 }),
  glow: new THREE.MeshBasicMaterial({ vertexColors: true }),
  glass: new THREE.MeshLambertMaterial({ color: 0xbfe8ff, transparent: true, opacity: .16, depthWrite: false }),
};

// ---------- geometry builder ----------
const _c = new THREE.Color(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler();
export function paint(geo, color, { flat = true, jitter = 0 } = {}) {
  let g = geo.index ? geo.toNonIndexed() : geo.clone();
  for (const k of Object.keys(g.attributes)) if (k !== 'position' && (flat || k !== 'normal')) g.deleteAttribute(k);
  if (flat) g.computeVertexNormals();
  const n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i += 3) {
    _c.set(color); if (jitter) _c.multiplyScalar(1 + (rnd() - .5) * jitter);
    for (let j = 0; j < 3; j++) _c.toArray(a, (i + j) * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
}
export const solidParts = [];
export class Builder {
  constructor(zone) { this.zone = zone; this.b = { lit: [], glow: [], lit2: [], metal: [] }; this.col = []; }
  // o: p position, r rotation, s scale, c solid?, mat material name, hide = only a collider
  add(geo, color, o = {}) {
    const p = o.p || [0, 0, 0], r = o.r || [0, 0, 0], s = o.s === undefined ? [1, 1, 1] : (Array.isArray(o.s) ? o.s : [o.s, o.s, o.s]);
    _m.compose(V(...p), _q.setFromEuler(_e.set(...r, 'YXZ')), V(...s));
    if (!o.hide) { const g = paint(geo, color, { flat: !o.smooth, jitter: o.j ?? .1 }); g.applyMatrix4(_m); this.b[o.mat || 'lit'].push(g); }
    if (o.c) this.collide(geo, _m);
    return this;
  }
  collide(geo, m) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const k of Object.keys(g.attributes)) if (k !== 'position') g.deleteAttribute(k);
    g = new THREE.BufferGeometry().setAttribute('position', g.attributes.position);
    if (m) g.applyMatrix4(m); this.col.push(g);
  }
  raw(geo, mat = 'lit') { this.b[mat].push(geo); return this; }
  box(w, h, d, color, x, y, z, o = {}) { return this.add(new THREE.BoxGeometry(w, h, d), color, { p: [x, y, z], c: true, ...o }); }
  cyl(rt, rb, h, color, x, y, z, o = {}) { return this.add(new THREE.CylinderGeometry(rt, rb, h, o.seg || 10, 1, !!o.open), color, { p: [x, y, z], c: true, ...o }); }
  sph(r, color, x, y, z, o = {}) { return this.add(new THREE.IcosahedronGeometry(r, o.d ?? 1), color, { p: [x, y, z], ...o }); }
  // a beam between two points
  beam(a, b, r, color, o = {}) {
    const d = b.clone().sub(a), L = d.length(), g = new THREE.CylinderGeometry(r, r, L, o.seg || 6);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize())); g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
    return this.add(g, color, o);
  }
  build(parent = this.zone) {
    const out = [];
    for (const k in this.b) if (this.b[k].length) {
      const me = new THREE.Mesh(mergeGeometries(this.b[k]), M[k]); me.matrixAutoUpdate = false; parent.add(me); out.push(me); this.b[k] = [];
    }
    if (this.col.length) { this.zone.updateWorldMatrix(true, false); const g = mergeGeometries(this.col); g.applyMatrix4(this.zone.matrixWorld); solidParts.push(g); this.col = []; }
    return out;
  }
}

// ---------- collisions ----------
let bvh = null; const dyn = [];
export function finishSolids() { bvh = new MeshBVH(mergeGeometries(solidParts)); return solidParts.reduce((a, g) => a + g.attributes.position.count / 3, 0); }
let ground = () => 0; export const setGround = f => { ground = f; }; export const groundY = (x, z) => ground(x, z);
// movable solid box, in a zone's own coordinates
export function door(zone, min, max) { const d = { zone, box: new THREE.Box3(V(...min), V(...max)), on: true, inv: null }; dyn.push(d); return d; }
const _b = new THREE.Box3(), _t = V(), _n = V(), _l = V();
// push a ball out of anything solid. Returns true on contact; normal goes in n.
export function resolve(p, r, n) {
  let hit = false; n.set(0, 0, 0);
  const g = ground(p.x, p.z);
  if (p.y < g + r) {
    const e = .4; _n.set(ground(p.x - e, p.z) - ground(p.x + e, p.z), 2 * e, ground(p.x, p.z - e) - ground(p.x, p.z + e)).normalize();
    p.y = g + r; n.add(_n); hit = true;
  }
  _b.min.set(p.x - r, p.y - r, p.z - r); _b.max.set(p.x + r, p.y + r, p.z + r);
  bvh.shapecast({
    intersectsBounds: box => box.intersectsBox(_b),
    intersectsTriangle: tri => {
      tri.closestPointToPoint(p, _t); const d = _t.distanceTo(p);
      if (d < r && d > 1e-6) { _t.subVectors(p, _t).divideScalar(d); p.addScaledVector(_t, r - d); n.add(_t); hit = true; }
      return false;
    },
  });
  for (const d of dyn) if (d.on) {
    d.inv ||= d.zone.matrixWorld.clone().invert();
    _l.copy(p).applyMatrix4(d.inv); d.box.clampPoint(_l, _t); const q = _l.distanceTo(_t);
    if (q < r && q > 1e-6) { _t.subVectors(_l, _t).divideScalar(q).transformDirection(d.zone.matrixWorld); p.addScaledVector(_t, r - q); n.add(_t); hit = true; }
  }
  if (hit && n.lengthSq() > 1e-9) n.normalize(); else if (hit) n.set(0, 1, 0);
  return hit;
}
const _ray = new THREE.Ray();
export function clearLine(a, b) {
  const d = b.clone().sub(a), L = d.length(); _ray.set(a, d.normalize());
  const h = bvh.raycastFirst(_ray, THREE.DoubleSide); return !h || h.distance > L - .3;
}

// how far a shot travels before it hits something solid
export function castRay(o, d, max = 60) {
  _ray.set(o, d); const h = bvh.raycastFirst(_ray, THREE.DoubleSide); let L = h ? Math.min(max, h.distance) : max;
  for (let t = .5; t < L; t += .5) if (o.y + d.y * t < ground(o.x + d.x * t, o.z + d.z * t)) { L = t; break; } return L;
}

// ---------- zones: a patch of land with its own coordinates, +z faces the island centre ----------
export function zone(name, deg, dist) {
  const a = deg * Math.PI / 180, g = new THREE.Group();
  g.position.set(Math.sin(a) * dist, H0, -Math.cos(a) * dist); g.rotation.y = -a; g.updateMatrixWorld(true);
  g.name = name; g.inv = g.matrixWorld.clone().invert(); G.scene.add(g); G.zones[name] = g; return g;
}
export const toLocal = (z, p, out = V()) => out.copy(p).applyMatrix4(z.inv);
export const toWorld = (z, x, y, zz) => V(x, y, zz).applyMatrix4(z.matrixWorld);

// ---------- signs ----------
export function sign(w, h, lines, o = {}) {
  const px = o.px || 256, c = document.createElement('canvas'); c.width = px; c.height = Math.round(px * h / w);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: !!o.alpha, side: o.double ? THREE.DoubleSide : THREE.FrontSide, fog: o.fog !== false }));
  m.set = (ls, bg = o.bg || '#2b1a10') => {
    const x = c.getContext('2d'), W = c.width, H = c.height; x.clearRect(0, 0, W, H);
    x.fillStyle = bg; x.beginPath(); x.roundRect(2, 2, W - 4, H - 4, o.alpha ? H * .12 : 0); x.fill();
    if (o.edge) { x.strokeStyle = o.edge; x.lineWidth = Math.max(4, H * .03); x.strokeRect(x.lineWidth, x.lineWidth, W - 2 * x.lineWidth, H - 2 * x.lineWidth); }
    ls = ls.map(l => typeof l === 'string' ? { t: l } : l); const tot = ls.reduce((a, l) => a + (l.s || 1), 0); let y = H * .06; const uh = H * .88 / tot;
    x.textAlign = o.align || 'center'; x.textBaseline = 'middle';
    for (const l of ls) {
      const lh = uh * (l.s || 1); let f = lh * .78; x.font = `900 ${f}px "Trebuchet MS",Verdana,sans-serif`;
      const tw = x.measureText(l.t).width; if (tw > W * .9) { f *= W * .9 / tw; x.font = `900 ${f}px "Trebuchet MS",Verdana,sans-serif`; }
      x.fillStyle = l.c || o.color || '#ffe9b0'; x.fillText(l.t, o.align === 'left' ? W * .05 : W / 2, y + lh / 2); y += lh;
    }
    tex.needsUpdate = true;
  };
  m.set(lines); return m;
}
export function put(z, m, x, y, zz, ry = 0, rx = 0) { m.position.set(x, y, zz); m.rotation.set(rx, ry, 0, 'YXZ'); z.add(m); m.updateMatrixWorld(true); return m; }

// ---------- big push buttons ----------
export const buttons = [];
const capG = new THREE.CylinderGeometry(.13, .14, .08, 20);
const capM = {};
export function button(z, B, x, zz, color, press, o = {}) {
  const y = o.y || 0;
  if (!o.noPost) { B.cyl(.17, .22, .5, 0x5b4030, x, y + .25, zz); B.cyl(.19, .19, .05, 0x222222, x, y + .52, zz, { c: false }); }
  const mat = capM[color] ||= new THREE.MeshLambertMaterial({ color, emissive: color, emissiveIntensity: .35 });
  const m = new THREE.Mesh(capG, mat); m.position.set(x, y + .58, zz); z.add(m); m.updateWorldMatrix(true, false);
  const b = { mesh: m, pos: V().setFromMatrixPosition(m.matrixWorld), y0: m.position.y, press, t: 0, on: true, inside: [false, false], zone: z };
  buttons.push(b); return b;
}
export function pressButton(b) {
  if (b.t > 0 || !b.on) return; b.t = b.quick ? .22 : .7; G.audio.play('click'); b.press();
}
G.updaters.push(dt => { for (const b of buttons) if (b.t > 0) { b.t -= dt; b.mesh.position.y = b.y0 - .045 * clamp(b.t / .35, 0, 1); } });

// ---------- particles ----------
const PN = 260; let pp, pv = [], pi = 0;
export function initBits() {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(PN * 3).fill(-999), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(PN * 3), 3));
  pp = new THREE.Points(g, new THREE.PointsMaterial({ size: .09, vertexColors: true })); pp.frustumCulled = false; G.scene.add(pp);
  for (let i = 0; i < PN; i++) pv.push({ v: V(), t: 0 });
  G.updaters.push(dt => {
    const a = g.attributes.position; let any = false;
    for (let i = 0; i < PN; i++) { const q = pv[i]; if (q.t <= 0) continue; any = true; q.t -= dt; q.v.y -= 7 * dt; if (q.t <= 0) a.setXYZ(i, 0, -999, 0); else a.setXYZ(i, a.getX(i) + q.v.x * dt, a.getY(i) + q.v.y * dt, a.getZ(i) + q.v.z * dt); }
    if (any) a.needsUpdate = true; pp.visible = any;
  });
}
export function burst(p, n, colors, sp = 3, life = 1) {
  const a = pp.geometry.attributes;
  for (let k = 0; k < n; k++) {
    const i = pi = (pi + 1) % PN; a.position.setXYZ(i, p.x, p.y, p.z); _c.set(colors[k % colors.length]); a.color.setXYZ(i, _c.r, _c.g, _c.b);
    pv[i].v.set(Math.random() - .5, Math.random() * .9 + .1, Math.random() - .5).multiplyScalar(sp * 1.6); pv[i].t = life * (.6 + Math.random() * .6);
  }
  a.position.needsUpdate = a.color.needsUpdate = true; pp.visible = true;
}
