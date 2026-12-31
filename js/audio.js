// Every sound is made in code, so there are no sound files to download.
import { G, clamp } from './core.js';
export class Audio {
  constructor() { this.on = false; this.want = 'island'; this.step = 0; this.next = 0; }
  start() {
    if (this.on) { this.c.resume(); return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    const c = this.c = new C(); this.out = c.createDynamicsCompressor(); this.master = c.createGain(); this.master.gain.value = .7; this.out.connect(this.master); this.master.connect(c.destination);
    const n = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; this.noise = n;
    // sea and wind that never stops
    const s = c.createBufferSource(); s.buffer = n; s.loop = true; const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420; const g = this.sea = c.createGain(); g.gain.value = .05; s.connect(f).connect(g).connect(this.out); s.start();
    this.crowd = c.createGain(); this.crowd.gain.value = 0; const s2 = c.createBufferSource(); s2.buffer = n; s2.loop = true; s2.playbackRate.value = .7; const f2 = c.createBiquadFilter(); f2.type = 'bandpass'; f2.frequency.value = 700; f2.Q.value = .8; s2.connect(f2).connect(this.crowd).connect(this.out); s2.start();
    this.music = c.createGain(); this.music.gain.value = .16; this.music.connect(this.out);
    this.on = true; this.next = c.currentTime + .1;
  }
  tone(f0, f1, len, vol, type = 'sine', at = 0, dest) {
    const c = this.c, t = c.currentTime + at, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + len);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g).connect(dest || this.out); o.start(t); o.stop(t + len + .05);
  }
  hiss(f0, f1, len, vol, at = 0, q = 1, type = 'bandpass') {
    const c = this.c, t = c.currentTime + at, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + len);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + len); s.connect(f).connect(g).connect(this.out); s.start(t, Math.random()); s.stop(t + len + .05);
  }
  play(n, v = 1) {
    if (!this.on) return; const T = this.tone.bind(this), H = this.hiss.bind(this);
    switch (n) {
      case 'pat': T(150 + Math.random() * 40, 70, .09, .16 * v, 'sine'); H(900, 300, .05, .07 * v); break;
      case 'click': T(500, 900, .07, .2, 'square'); break;
      case 'coin': T(988, 988, .08, .18, 'square'); T(1319, 1319, .3, .18, 'square', .08); break;
      case 'nope': T(220, 180, .16, .2, 'sawtooth'); T(160, 120, .28, .2, 'sawtooth', .16); break;
      case 'punch': T(190, 45, .16, .6 * v, 'sine'); H(1500, 200, .1, .5 * v); break;
      case 'block': T(420, 300, .1, .25, 'triangle'); H(2500, 1500, .05, .25); break;
      case 'ouch': T(330, 130, .2, .5, 'sawtooth'); H(700, 150, .14, .5); break;
      case 'swing': H(500, 1600, .16, .14); break;
      case 'ook': for (let i = 0; i < 3; i++) T(320 + i * 60, 520 + i * 70, .1, .2 * v, 'triangle', i * .13); break;
      case 'bell': T(880, 875, 1.2, .35, 'triangle'); T(2210, 2200, .7, .14, 'sine'); break;
      case 'beep': T(440, 440, .16, .25, 'square'); break;
      case 'go': T(880, 880, .45, .28, 'square'); break;
      case 'win': [523, 659, 784, 1047, 784, 1047].forEach((f, i) => T(f, f, .2, .2, 'square', i * .13)); break;
      case 'lose': [392, 370, 349, 262].forEach((f, i) => T(f, f * .97, .3, .2, 'triangle', i * .25)); break;
      case 'cheer': H(700, 1100, 2.2, .35, 0, .6); for (let i = 0; i < 7; i++) T(500 + Math.random() * 500, 900 + Math.random() * 500, .16, .05, 'triangle', Math.random() * 1.4); break;
      case 'splash': H(1800, 300, .7, .55 * v, 0, .5); break;
      case 'swim': H(900, 350, .25, .13 * v, 0, .6); break;
      case 'whoosh': H(300, 1400, .8, .2, 0, .7); break;
      case 'slam': T(90, 30, .5, .8, 'sine'); H(500, 80, .35, .7, 0, .5, 'lowpass'); break;
      case 'scream': T(700, 1500, .25, .28, 'sawtooth'); T(1500, 380, .8, .28, 'sawtooth', .22); T(1430, 350, .8, .2, 'square', .24); H(2500, 700, .9, .3, .1); break;
      case 'boo': T(240, 420, .5, .25, 'sine'); T(420, 170, 1, .25, 'sine', .45); break;
      case 'rattle': for (let i = 0; i < 12; i++) T(900 + Math.random() * 700, 700, .03, .16, 'square', i * .055); break;
      case 'clack': T(1100 + Math.random() * 500, 500, .035, .2 * v, 'square'); T(800, 400, .03, .14 * v, 'square', .06); break;
      case 'creak': for (let i = 0; i < 16; i++) T(140 + i * 9 + Math.random() * 30, 130 + i * 9, .05, .09, 'sawtooth', i * .06); break;
      case 'growl': T(75, 48, 1.1, .5, 'sawtooth'); T(82, 40, 1.1, .4, 'square'); H(200, 90, 1, .5, 0, .8); break;
      case 'thump': T(60, 30, .22, .8 * v, 'sine'); break;
      case 'zap': T(1500, 220, .16, .22 * v, 'square'); break;
      case 'beam': T(620 + Math.random() * 40, 560, .13, .09, 'sawtooth'); break;
      case 'jet': H(500, 900, .22, .12 * v, 0, .5); T(95, 110, .2, .1 * v, 'sawtooth'); break;
      case 'pop': T(700, 120, .08, .4, 'square'); H(3000, 800, .07, .4); break;
      case 'warp': T(180, 1600, .9, .22, 'sawtooth'); T(270, 2400, .9, .15, 'sine', .05); H(400, 4000, .9, .2, 0, .8); break;
      case 'honk': T(330, 330, .3, .16, 'square'); T(415, 415, .3, .16, 'square'); break;
      case 'squirt': H(2600, 1300, .12, .22, 0, 1.4); break;
      case 'throw': H(600, 1900, .13, .2); break;
      case 'pew': T(900, 260, .12, .2, 'triangle'); T(450, 200, .1, .1, 'square'); break;
      case 'squeak': T(700, 1500, .07, .3, 'square'); T(1500, 800, .09, .25, 'square', .08); break;
      case 'splat': H(900, 180, .22, .55, 0, .6); T(220, 70, .12, .3, 'sine'); break;
      case 'boing': T(160, 520, .1, .35, 'triangle'); T(520, 240, .12, .3, 'triangle', .1); T(240, 380, .12, .2, 'triangle', .22); break;
      case 'blip': T(500 + Math.random() * 300, 1100, .07, .16, 'sine'); break;
      case 'clang': T(620, 600, .45, .3, 'triangle'); T(1480, 1450, .3, .16, 'square'); break;
      case 'boom': T(120, 32, .4, .7, 'sine'); H(700, 90, .35, .6, 0, .5, 'lowpass'); break;
      case 'magic': [880, 1175, 1568].forEach((f, i) => T(f, f * 1.1, .12, .14, 'triangle', i * .05)); break;
      case 'ray': T(1800, 500, .2, .16, 'sine'); T(1300, 400, .2, .1, 'square', .02); break;
      case 'parp': T(150, 62, .5, .5, 'sawtooth'); T(95, 48, .55, .45, 'square', .04); H(500, 200, .4, .2); break;
      case 'siren': for (let i = 0; i < 4; i++) T(i % 2 ? 640 : 860, i % 2 ? 860 : 640, .38, .13 * v, 'triangle', i * .38); break;
      case 'alarm': for (let i = 0; i < 4; i++) T(i % 2 ? 700 : 980, i % 2 ? 700 : 980, .13, .22, 'square', i * .15); break;
      case 'charge': T(260, 760, .5 * v, .14, 'triangle'); break;
      case 'hiss': H(5000, 3500, .7, .25, 0, 2); break;
    }
  }
  // tiny tune player: funfair waltz, arena drums, haunted drone
  update(near) {
    if (!this.on) return; const c = this.c, dark = G.mode === 'dark';
    this.sea.gain.value = dark ? .006 : G.world === 'city' ? .012 : G.world === 'space' ? .02 : G.world === 'cave' ? .006 : G.world !== 'island' ? 0 : .05; this.crowd.gain.value += ((near.arena < 14 && !dark ? .06 : 0) - this.crowd.gain.value) * .05;
    const mode = dark ? 'dark' : G.world === 'city' ? 'city' : G.world !== 'island' ? 'space' : near.funfair < 30 ? 'fair' : near.arena < 16 ? 'arena' : near.shop < 22 ? 'shop' : 'island';
    const vol = mode === 'fair' ? clamp(1.2 - near.funfair / 30, .05, 1) * .2 : mode === 'island' ? .08 : .14; this.music.gain.value += (vol - this.music.gain.value) * .05;
    if (mode !== this.cur) { this.cur = mode; this.step = 0; }
    while (this.next < c.currentTime + .15) {
      if (this.next < c.currentTime - .5) this.next = c.currentTime;
      const at = this.next - c.currentTime, s = this.step++, n = (m, len, ty, v = .5) => this.tone(440 * 2 ** ((m - 69) / 12), 440 * 2 ** ((m - 69) / 12), len, v, ty, Math.max(0, at), this.music); let d = .2;
      if (mode === 'fair') {
        const b = [48, 43, 41, 43, 48, 45, 43, 48], tune = [76, 0, 79, 84, 0, 83, 81, 79, 77, 74, 0, 0, 77, 0, 81, 86, 0, 84, 83, 81, 79, 76, 0, 0, 79, 0, 76, 72, 0, 76, 81, 0, 84, 83, 81, 77, 79, 0, 83, 86, 83, 79, 84, 0, 79, 72, 0, 0];
        const bar = Math.floor(s / 6) % 8, k = s % 6; if (k === 0) n(b[bar], .3, 'triangle', .8); if (k === 2 || k === 4) { n(b[bar] + 12, .12, 'square', .2); n(b[bar] + 16, .12, 'square', .2); } const m = tune[s % 48]; if (m) n(m, .24, 'square', .3); d = .17;
      } else if (mode === 'arena') { if ([0, 3, 6, 8, 11, 14].includes(s % 16)) n(s % 16 === 8 ? 38 : 33, .18, 'triangle', 1.2); if (s % 4 === 2) n(57, .05, 'square', .15); d = .15; }
      else if (mode === 'shop') { const ch = [[60, 64, 67], [57, 60, 64], [53, 57, 60], [55, 59, 62]][Math.floor(s / 8) % 4]; n(ch[[0, 1, 2, 1][s % 4]] + 12, .2, 'triangle', .4); if (s % 4 === 0) n(ch[0] - 12, .4, 'sine', .6); d = .2; }
      else if (mode === 'city') { const r = [45, 45, 50, 52][Math.floor(s / 16) % 4], k = s % 16; if ([0, 3, 6, 10, 12].includes(k)) n(r, .16, 'triangle', 1); if (k % 8 === 4) n(r + 24, .06, 'square', .25); if ([2, 5, 7, 11, 14].includes(k) && (s >> 4) % 2) n(r + 24 + [0, 3, 5, 7, 10][(s * 7) % 5], .14, 'square', .22); d = .15; }
      else if (mode === 'space') { const ch = [[57, 64, 69, 72, 76], [53, 60, 65, 69, 76], [48, 55, 64, 67, 74], [55, 62, 67, 71, 74]][Math.floor(s / 16) % 4], k = s % 16; n(ch[[0, 2, 4, 3, 1, 3, 4, 2][s % 8]] + 12, .3, 'triangle', .35); if (k === 0) n(ch[0] - 12, 2.2, 'sine', .9); if (k === 8) n(ch[1] - 12, 1.2, 'sine', .5); d = .17; }
      else if (mode === 'dark') { if (s % 8 === 0) { n(31, 2.6, 'sawtooth', .5); n(37, 2.6, 'sine', .6); } if (s % 8 === 5 && Math.random() < .7) n([79, 80, 85, 73][s % 4], 1.4, 'sine', .3); d = .4; }
      else { const sc = [60, 62, 64, 67, 69, 72, 74, 76]; if (Math.random() < .42) n(sc[Math.floor(Math.random() * 8)] + 0, .4, 'triangle', .5); if (s % 8 === 0) n([36, 41, 43, 36][Math.floor(s / 8) % 4] + 12, .8, 'sine', .8); if (Math.random() < .02) this.tone(1800 + Math.random() * 900, 2600, .12, .05, 'sine', at); d = .22; }
      this.next += d;
    }
  }
}
