// Starts everything up and runs the game loop.
import * as THREE from 'three';
import { G, V, H0, M, initBits, finishSolids, sign, clamp, lerp, toWorld, burst } from './core.js';
import { Audio } from './audio.js';
import { buildIsland, PLACES } from './island.js';
import { buildArena } from './arena.js';
import { buildShop } from './shop.js';
import { buildFunfair } from './funfair.js';
import { buildWaterpark } from './waterpark.js';
import { buildHaunted } from './haunted.js';
import { Player } from './player.js';
import { buildCity } from './city.js';
import { buildSpace } from './space.js';
import { buildCave } from './cave.js';
import { buildRockets } from './rocket.js';
import { initPowers } from './powers.js';
import { initWeapons, buildHut } from './weapons.js';

const $ = id => document.getElementById(id); G.load();
const scene = G.scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(75, innerWidth / innerHeight, .04, 900);
const ren = G.ren = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); ren.setPixelRatio(Math.min(devicePixelRatio, 1.5)); ren.setSize(innerWidth, innerHeight); ren.xr.enabled = true; ren.xr.setReferenceSpaceType('local-floor'); $('game').appendChild(ren.domElement);
addEventListener('resize', () => { if (ren.xr.isPresenting) return; cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); ren.setSize(innerWidth, innerHeight); });

// lights and mood
const sky = new THREE.HemisphereLight(0xdff2ff, 0xc9bd9a, 2.1), sun = new THREE.DirectionalLight(0xfff0cf, 1.8), lamp = new THREE.PointLight(0xffb866, 0, 9, 1.4); sun.position.set(60, 90, 45); scene.add(sky, sun, sun.target, lamp); const dayC = new THREE.Color(0xbfe6fb), nightC = new THREE.Color(0x352c55); scene.background = dayC; scene.fog = new THREE.Fog(0xbfe6fb, 90, 420);
const SOLO = ['space', 'cave', 'orbit', 'moon', 'mars', 'jupiter', 'uranus']; // places where nothing else is drawn
G.setMode = m => { G.mode = m; const d = m === 'dark'; scene.background = d ? nightC : dayC; scene.fog.color.copy(d ? nightC : dayC); scene.fog.near = d ? 12 : 90; scene.fog.far = d ? 60 : 420; sky.intensity = d ? 5.6 : 2.1; sky.color.set(d ? 0xd6cfff : 0xdff2ff); sun.intensity = d ? 0 : 1.8; const town = G.world === 'city', only = SOLO.includes(G.world) ? G.world : '', space = !!only; G.outdoors.visible = !d && !town && !space; G.heaven.visible = !d && !space; stars.visible = false; G.heaven.position.z = town ? G.zones.city.position.z : 0; for (const k in G.zones) G.zones[k].visible = d ? k === 'haunted' : only ? k === only : !SOLO.includes(k) && (k === 'city') === town; };
// the sky from day (0) to deep space (1), with stars coming out
const mix = new THREE.Color(), deep = new THREE.Color(0x070720), blue = new THREE.Color(0x2f6fd8), stars = (() => { const n = 900, a = new Float32Array(n * 3), v = V(); for (let i = 0; i < n; i++) { v.set(Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random() * 2 - 1).normalize().multiplyScalar(800).toArray(a, i * 3); } const m = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(a, 3)), new THREE.PointsMaterial({ color: 0xffffff, size: 3.2, sizeAttenuation: false, transparent: true, fog: false, depthWrite: false })); m.frustumCulled = false; m.visible = false; m.renderOrder = -1; scene.add(m); return m; })();
G.sky = t => { if (t <= 0) { scene.background = dayC; scene.fog.color.copy(dayC); stars.visible = false; return; } t < .5 ? mix.copy(dayC).lerp(blue, t * 2) : mix.copy(blue).lerp(deep, t * 2 - 1); scene.background = mix; scene.fog.color.copy(mix); stars.visible = t > .25; stars.material.opacity = clamp((t - .25) / .6, 0, 1); stars.position.copy(P.head); };
G.air = (c, t, night) => { mix.set(c).lerp(deep, t); scene.background = mix; scene.fog.color.copy(mix); stars.visible = night || t > .25; stars.material.opacity = night ? 1 : clamp((t - .25) / .6, 0, 1); stars.position.copy(P.head); };
G.world = 'island';

G.audio = new Audio(); initBits(); buildIsland(); buildArena(); buildShop(); buildHaunted(); buildWaterpark(); buildFunfair(); buildCity(); buildHut(); buildSpace(); buildCave(); buildRockets(); const tris = finishSolids();
const P = G.player = new Player(scene, cam, ren); initPowers(); initWeapons(); G.startCity(); P.place(V(0, H0 + .6, 0), 0); G.setMode('day');
G.home = () => { G.heist.cancel(); G.fight.cancel(); G.haunt.cancel(); if (G.space.busy) return; if (P.mode === 'ride') return G.offRide?.(); if (P.mode === 'busy') return; G.fadeTo(() => { G.shrink(); G.space.cancel(); if (G.world !== 'city' && G.world !== 'island') { G.world = 'island'; G.setMode('day'); } P.mode = 'free'; P.drive = null; P.place(G.world === 'city' ? toWorld(G.zones.city, 0, .8, 4) : V(0, H0 + .6, 0), 0); }); };
G.travel = to => { if (P.mode !== 'free' || G.world === to) return; G.fight.cancel(); G.job?.cancel(); G.heist.cancel(); G.audio.play('warp'); P.buzz(0, .8, 400); P.buzz(1, .8, 400); burst(P.head, 60, [0x37e6ff, 0xffffff, 0xb57bff], 2.5, .8); G.fadeTo(() => { G.shrink(); G.world = to; G.setMode('day'); if (to === 'city') { P.place(toWorld(G.zones.city, 0, .8, 4), 0); G.toast('Welcome to Monkey City!\nGo in any building, and visit the GUN SHOP', 4); } else { P.place(V(3, H0 + .6, 1), 0); G.toast('Back on the island', 2.5); } }); };

// fades and flashes: a ball around your eyes
const veil = new THREE.Mesh(new THREE.SphereGeometry(.3, 12, 8), new THREE.MeshBasicMaterial({ color: 0, side: THREE.BackSide, transparent: true, opacity: 0, depthTest: false, depthWrite: false, fog: false })); veil.renderOrder = 99; veil.frustumCulled = false; veil.visible = false; cam.add(veil); let fade = null, flash = 0;
G.fadeTo = cb => { if (fade && !fade.did) { const a = fade.cb; fade.cb = () => { a(); cb(); }; return; } fade = { t: 0, cb, did: false }; }; G.flash = a => { flash = a; };
G.updaters.push(dt => { let o = 0; if (fade) { fade.t += dt; if (!fade.did && fade.t > .28) { fade.did = true; fade.cb(); } o = fade.did ? clamp(1 - (fade.t - .34) / .4, 0, 1) : clamp(fade.t / .25, 0, 1); if (fade.did && o <= 0) fade = null; } flash = Math.max(0, flash - dt * 1.6); veil.material.color.set(o > 0 ? 0 : 0xd00000); veil.material.opacity = Math.max(o, flash * .8); veil.visible = veil.material.opacity > .003; });

// messages that float in front of you, and a watch showing your money
const note = sign(1.5, .5, ['...'], { px: 640, alpha: true, bg: 'rgba(20,12,8,.82)', fog: false }); note.material.depthTest = false; note.renderOrder = 90; note.visible = false; scene.add(note); let noteT = 0; const np = V();
G.toast = (t, s = 2.4) => { const l = t.split('\n'); note.set(l.map((x, i) => i ? { t: x, s: .75, c: '#fff' } : { t: x, s: 1.1 })); noteT = s; const e = $('toast'); e.textContent = t; e.style.opacity = 1; };
const watch = sign(.13, .075, ['£50'], { px: 192, bg: '#10131a', edge: '#ffd23f', fog: false }); scene.add(watch);
G.onMoney = () => { const f = G.fight?.on; watch.set(f ? [{ t: '♥ ' + Math.max(0, Math.ceil(P.hp)), c: '#ff6b6b' }] : [{ t: '£' + G.save.money, c: '#7dff8a' }]); $('money').textContent = '£' + G.save.money + (f ? `   ♥ ${Math.max(0, Math.ceil(P.hp))}` : ''); }; G.onMoney();
const wq = new THREE.Quaternion(), wo = V();
G.updaters.push(dt => {
  const vr = ren.xr.isPresenting; if (noteT > 0) { noteT -= dt; if (noteT <= 0) $('toast').style.opacity = 0; } note.visible = vr && noteT > 0;
  if (note.visible) { const y = P.heading; note.scale.setScalar(P.sz); np.set(-Math.sin(y) * 1.5, -.12, -Math.cos(y) * 1.5).multiplyScalar(P.sz).add(P.head); note.userData.on ? note.position.lerp(np, 1 - Math.exp(-6 * dt)) : note.position.copy(np); note.lookAt(P.head); } note.userData.on = note.visible;
  const h = P.hands[0]; watch.visible = vr && h.active; if (watch.visible) { watch.scale.setScalar(P.sz); wo.set(0, .062, .075).multiplyScalar(P.sz).applyQuaternion(h.q); watch.position.copy(h.pos).add(wo); watch.quaternion.copy(h.q).multiply(wq.setFromAxisAngle(V(1, 0, 0), -1.1)); }
});

// how far you are from everything decides what gets drawn and which tune plays
const near = {}; let fc = 0, ft = 0; G.fps = 0;
function step(dt, frame) {
  G.time += dt; const s = ren.xr.getSession(); if (s && frame) { const ref = ren.xr.getReferenceSpace(); if (ref) P.readVR(frame, ref); } else P.readPC(dt);
  P.update(dt); for (const u of G.updaters) u(dt, G.time);
  for (const [n] of PLACES) near[n] = Math.hypot(P.head.x - G.zones[n].position.x, P.head.z - G.zones[n].position.z); G.audio.update(near);
  if (G.mode === 'dark') { const h = P.hands[1]; lamp.position.copy(h.active ? h.pos : P.head).y += .12; lamp.intensity = (S5() * .5 + 3.4); } else lamp.intensity = 0;
}
const S5 = () => Math.sin(G.time * 13) * Math.sin(G.time * 7.3) + Math.sin(G.time * 23) * .4;
G.step = step; let last = 0, playing = false; G.auto = true;
ren.setAnimationLoop((t, frame) => { const dt = clamp((t - last) / 1000, .001, .034); last = t; if (!G.auto) { G.hook?.(frame); return; } if (playing || ren.xr.isPresenting) step(dt, frame); else { const a = t * .00006; cam.position.set(0, 0, 0); P.yaw = a; P.sync(); P.pitch = 0; for (const u of G.updaters) u(dt, G.time += dt); } ren.render(scene, cam); fc++; ft += dt; if (ft > 1) { G.fps = fc; fc = ft = 0; } });
P.rig.position.y += 9; P.body.g.visible = false; // title screen looks down on the island

const begin = () => { $('menu').hidden = true; if (!playing) { playing = true; P.body.g.visible = true; P.mode = 'free'; P.pitch = 0; G.world = 'island'; G.setMode('day'); P.place(V(0, H0 + .6, 0), 0); } G.audio.start(); }; G.begin = begin;
async function enterVR() {
  try {
    const s = await navigator.xr.requestSession('immersive-vr', { requiredFeatures: ['local-floor'] }); G.audio.start(); ren.xr.setFoveation(1); await ren.xr.setSession(s); begin(); setTimeout(() => P.place(V(0, H0 + .6, 0), 0), 400); G.toast('Welcome to Monkey Mayhem!\nPush off the ground with your hands', 6);
    s.addEventListener('end', () => { playing = false; G.fight.cancel(); G.haunt.cancel(); G.job?.cancel(); G.heist.cancel(); G.shrink(); G.space.cancel(); G.world = 'island'; G.setMode('day'); P.mode = 'free'; P.drive = null; $('menu').hidden = false; $('hud').hidden = true; P.body.g.visible = false; P.rig.position.y = 10; cam.fov = 75; cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); ren.setSize(innerWidth, innerHeight); });
  } catch (e) { $('msg').textContent = 'VR did not start: ' + e.message + '. Try again, or reload the page.'; }
}
$('vr').onclick = enterVR; $('pc').onclick = () => { begin(); $('hud').hidden = false; ren.domElement.requestPointerLock?.(); };
$('wipe').onclick = () => { if (confirm('Start again with £50 and lose your colours, outfits and wins?')) { G.reset(); P.dress(); G.refreshShop(); G.refreshArena(); G.refreshHouses(); G.refreshHut(); G.refreshRope(); G.furniture.refresh(); G.refreshGuns(); } };
const vrOK = navigator.xr ? await navigator.xr.isSessionSupported('immersive-vr').catch(() => false) : false; $('vr').disabled = !vrOK; $('msg').textContent = vrOK ? 'Headset ready. Clear some space around you first!' : 'To play in VR, open this same address in your Quest 2 browser. You can also play here with a keyboard and mouse.'; if (!vrOK) $('vr').textContent = 'VR headset not found';
document.body.dataset.ready = '1'; $('load').hidden = true; $('menu').hidden = false;

// keyboard and mouse
addEventListener('keydown', e => { P.keys[e.code] = true; if (playing && ['Space', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault(); }); addEventListener('keyup', e => { P.keys[e.code] = false; }); addEventListener('blur', () => { P.keys = {}; });
addEventListener('mousemove', e => { if (document.pointerLockElement === ren.domElement) { P.yaw -= e.movementX * .0024; P.pitch = clamp(P.pitch - e.movementY * .0024, -1.5, 1.5); } });
ren.domElement.addEventListener('mousedown', () => { if (!playing || ren.xr.isPresenting) return; if (document.pointerLockElement !== ren.domElement) ren.domElement.requestPointerLock?.(); else P.click(); });
window.GAME = G; G.THREE = THREE; G.tris = tris;
