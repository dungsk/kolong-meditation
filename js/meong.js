// 코롱이 멍: sit next to Korong and do nothing. Three scenes drawn on one canvas, sound from audio.js.
// Nothing is saved or counted here on purpose: rest is not a score.
import { ambient, crackle, unlock } from './audio.js';

const $ = id => document.getElementById(id);
const cv = $('view'), cx = cv.getContext('2d', { alpha: false });
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const rnd = (a, b) => a + Math.random() * (b - a), any = a => a[Math.random() * a.length | 0], clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const dog = new Image(); dog.src = '../kolong-arcade/lying.webp';
const INK = '#1d1836';
let W = 0, H = 0, z = 0, scene = null, held = null;

const fill = (c, fn) => { cx.beginPath(); fn(); cx.fillStyle = c; cx.fill(); };
const grad = (y0, y1, ...cs) => { const g = cx.createLinearGradient(0, y0, 0, y1); cs.forEach((c, i) => g.addColorStop(i / (cs.length - 1), c)); return g; };
const dot = (x, y, r, c) => fill(c, () => cx.arc(x, y, Math.max(0, r), 0, 7));
// a soft round light, drawn once per colour and reused
const LIGHT = {};
function light(x, y, r, rgb, a = 1) {
  if (!LIGHT[rgb]) {
    const c = LIGHT[rgb] = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d'), l = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    l.addColorStop(0, `rgba(${rgb},1)`); l.addColorStop(.35, `rgba(${rgb},.42)`); l.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = l; g.fillRect(0, 0, 128, 128);
  }
  cx.globalAlpha = a; cx.drawImage(LIGHT[rgb], x - r, y - r, r * 2, r * 2); cx.globalAlpha = 1;
}
// the parts that never move are painted once per size
let still = null;
function backdrop(fn) {
  if (!still || still.width !== cv.width || still.height !== cv.height || still.of !== scene) {
    still = document.createElement('canvas'); still.width = cv.width; still.height = cv.height; still.of = scene;
    const g = still.getContext('2d'); g.scale(cv.width / W, cv.width / W); fn(g);
  }
  cx.save(); cx.setTransform(1, 0, 0, 1, 0, 0); cx.drawImage(still, 0, 0); cx.restore();
}
function pup(x, y, w) { // Korong's own drawing, only breathing a little
  if (!dog.naturalWidth) return;
  const h = w * dog.naturalHeight / dog.naturalWidth, b = 1 + Math.sin(z * 1.5) * .014;
  cx.drawImage(dog, x - w / 2, y - h * b, w, h * b);
}

/* ---------- 불멍 ---------- */
const fire = {
  name: '불멍', hint: '화면을 누르면 장작을 넣어요', sound: 'fire', fuel: 1, sparks: [], logs: 0,
  at: () => ({ x: W * .62, y: Math.min(H * .68, H - 210), s: clamp(Math.min(W / 390, H / 760), .75, 1.5) }),
  dog() { const { x, y, s } = this.at(); return { x: x - 150 * s, y: y + 34 * s, w: 168 * s }; },
  tap() {
    this.fuel = Math.min(1.7, this.fuel + .35); this.logs = .5; crackle(3);
    const { x, y, s } = this.at();
    for (let i = 0; i < 16; i++) this.sparks.push({ x: x + rnd(-24, 24) * s, y: y - rnd(10, 40) * s, vx: rnd(-40, 40), vy: rnd(-170, -70), t: rnd(.8, 1.9) });
  },
  tick(dt) {
    this.fuel = Math.max(.72, this.fuel - dt * .012); this.logs = Math.max(0, this.logs - dt);
    if (Math.random() < dt * 5 * this.fuel) {
      const { x, y, s } = this.at(); this.sparks.push({ x: x + rnd(-22, 22) * s, y: y - rnd(30, 80) * s, vx: rnd(-14, 14), vy: rnd(-95, -40), t: rnd(1, 2.6) });
      if (Math.random() < .3) crackle(1);
    }
    for (const p of this.sparks) { p.t -= dt; p.x += (p.vx + Math.sin(z * 4 + p.y * .05) * 16) * dt; p.y += p.vy * dt; }
    this.sparks = this.sparks.filter(p => p.t > 0).slice(-80);
  },
  tongue(x, y, w, h, i, c) { // one flame: a drop whose tip leans with the air
    const lean = Math.sin(z * 3.1 + i * 2.1) * w * .34 + Math.sin(z * 7.3 + i) * w * .12, hh = h * (1 + Math.sin(z * 5.2 + i * 1.7) * .09 + Math.sin(z * 11 + i * 3) * .05);
    fill(c, () => {
      cx.moveTo(x - w / 2, y); cx.bezierCurveTo(x - w * .72, y - hh * .42, x - w * .1 + lean * .3, y - hh * .52, x + lean, y - hh);
      cx.bezierCurveTo(x + w * .34 + lean * .4, y - hh * .6, x + w * .74, y - hh * .36, x + w / 2, y); cx.quadraticCurveTo(x, y + w * .26, x - w / 2, y);
    });
  },
  draw() {
    const { x, y, s } = this.at(), f = this.fuel;
    backdrop(g => {
      const a = g.createLinearGradient(0, 0, 0, H); a.addColorStop(0, '#0c1233'); a.addColorStop(.45, '#2a2352'); a.addColorStop(.66, '#5a3560'); a.addColorStop(1, '#241a35'); g.fillStyle = a; g.fillRect(0, 0, W, H);
      for (let i = 0; i < W * H / 5200; i++) { g.globalAlpha = rnd(.25, .95); g.fillStyle = '#fff'; g.beginPath(); g.arc(rnd(0, W), rnd(0, y - 130 * s), rnd(.5, 1.5), 0, 7); g.fill(); }
      g.globalAlpha = 1; const ball = (p, q, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(W * .2 + p * s, H * .17 + q * s, r * s, 0, 7); g.fill(); };
      ball(0, 0, 25, '#fff3cf'); ball(-8, -5, 5, '#e8d8a8'); ball(7, 6, 4, '#e8d8a8'); ball(4, -10, 3, '#e8d8a8');
      for (const [c, up, size, gap] of [['#2b2149', 62, 1, 46], ['#1c1636', 26, 1.35, 62]]) for (let t = -20; t < W + 60; t += gap * s * rnd(.75, 1.15)) {
        const h = rnd(90, 150) * size * s, b = y - up * s + 34 * s; g.fillStyle = c;
        for (let k = 0; k < 4; k++) { const q = h * (1 - k * .24), ww = h * (.36 - k * .07); g.beginPath(); g.moveTo(t - ww, b - h + q); g.lineTo(t, b - h + q - h * .42); g.lineTo(t + ww, b - h + q); g.fill(); }
      }
      const e = g.createLinearGradient(0, y - 20 * s, 0, H); e.addColorStop(0, '#3a2a3f'); e.addColorStop(1, '#15101f'); g.fillStyle = e;
      g.beginPath(); g.moveTo(0, y - 6 * s); g.quadraticCurveTo(W / 2, y - 34 * s, W, y - 2 * s); g.lineTo(W, H); g.lineTo(0, H); g.fill();
      g.strokeStyle = '#5b4353'; g.lineWidth = 2; for (let i = 0; i < W / 9; i++) { const p = rnd(0, W), q = rnd(y + 40 * s, H), l = rnd(5, 12); g.beginPath(); g.moveTo(p, q); g.lineTo(p + rnd(-4, 4), q - l); g.stroke(); }
    });
    const flick = 1 + Math.sin(z * 9) * .035 + Math.sin(z * 23) * .02;
    cx.save(); cx.globalCompositeOperation = 'lighter'; light(x, y - 40 * s, 330 * s * f * flick, '255,120,40', .42);
    cx.save(); cx.translate(x, y + 18 * s); cx.scale(1, .26); light(0, 0, 270 * s * f * flick, '255,150,60', .6); cx.restore(); cx.restore();
    // stones behind, logs, flames, then a log and stones in front
    for (let i = 0; i < 9; i++) { const a = Math.PI + i / 8 * Math.PI; stone(x + Math.cos(a) * 62 * s, y + 10 * s + Math.sin(a) * 13 * s, 11 * s); }
    log(x, y + 4 * s, 108 * s, -.28, s); log(x, y + 4 * s, 108 * s, .28, s);
    cx.save(); cx.shadowColor = '#ff6a1e'; cx.shadowBlur = 24 * s;
    for (const [d, w, h, i] of [[-25, 36, 66, 1], [24, 38, 72, 2], [0, 58, 116, 3]]) this.tongue(x + d * s, y + 2 * s, w * s, h * s * f, i, '#f4511e');
    cx.restore();
    for (const [d, w, h, i] of [[-18, 24, 44, 4], [18, 25, 48, 5], [0, 40, 82, 6]]) this.tongue(x + d * s, y + 2 * s, w * s, h * s * f, i, '#ff9a2e');
    for (const [d, w, h, i] of [[-7, 18, 34, 7], [7, 20, 46, 8]]) this.tongue(x + d * s, y + 2 * s, w * s, h * s * f, i, '#ffe27a');
    log(x + 4 * s, y + 15 * s - this.logs * 60 * s, 92 * s, .06, s);
    for (let i = 0; i < 8; i++) { const a = i / 7 * Math.PI; stone(x + Math.cos(a) * 66 * s, y + 19 * s + Math.sin(a) * 13 * s, 12.5 * s); }
    const d = this.dog(); fill('#0008', () => cx.ellipse(d.x, d.y - 5, d.w * .42, d.w * .05, 0, 0, 7)); pup(d.x, d.y, d.w);
    cx.save(); cx.globalCompositeOperation = 'lighter'; for (const p of this.sparks) light(p.x, p.y, 5.5 * s, '255,190,90', Math.min(1, p.t)); cx.restore();
  },
};
function stone(x, y, r) {
  fill('#57506b', () => cx.ellipse(x, y, r, r * .78, 0, 0, 7)); cx.strokeStyle = INK; cx.lineWidth = 2; cx.stroke();
  fill('#ffb06a55', () => cx.ellipse(x, y - r * .3, r * .6, r * .28, 0, 0, 7));
}
function log(x, y, w, a, s) {
  const h = 17 * s; cx.save(); cx.translate(x, y); cx.rotate(a);
  cx.beginPath(); cx.roundRect(-w / 2, -h / 2, w, h, h / 2); cx.fillStyle = '#7c4a2b'; cx.fill(); cx.strokeStyle = INK; cx.lineWidth = 2.4 * s; cx.stroke();
  fill('#e0a66c', () => cx.ellipse(w / 2 - 5 * s, 0, 6 * s, h / 2 - 1, 0, 0, 7)); cx.stroke();
  cx.strokeStyle = '#54301c'; cx.lineWidth = 2 * s; cx.beginPath(); cx.moveTo(-w * .36, -2 * s); cx.lineTo(-w * .08, -2 * s); cx.moveTo(-w * .2, 3 * s); cx.lineTo(w * .16, 3 * s); cx.stroke(); cx.restore();
}

/* ---------- 비멍 ---------- */
const MIST = '#a9c0d8';
const rain = {
  name: '비멍', hint: '김 서린 창에 손가락으로 그려 보세요', sound: 'rain', drops: [], fog: null, last: null, back: 0,
  sill: () => H - Math.max(176, H * .22),
  dog() { return { x: W * .3, y: this.sill() + 12, w: clamp(W * .44, 150, 250) }; },
  cloth() { // the mist on the glass: wiping cuts holes in it, and it slowly comes back
    if (this.fog && this.fog.width === (W | 0) && this.fog.height === (H | 0)) return;
    this.fog = document.createElement('canvas'); this.fog.width = W; this.fog.height = H; this.g = this.fog.getContext('2d'); this.g.fillStyle = MIST; this.g.fillRect(0, 0, W, H);
  },
  cut(width, alpha, x0, y0, x1, y1) {
    const g = this.g; g.save(); g.globalCompositeOperation = 'destination-out'; g.globalAlpha = alpha; g.lineCap = 'round'; g.lineWidth = width;
    g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1 + .1, y1); g.stroke(); g.restore();
  },
  tap(x, y) { this.cloth(); this.last = [x, y]; this.cut(26, 1, x, y, x, y); },
  drag(x, y) { if (!this.last) return; this.cut(26, 1, ...this.last, x, y); this.last = [x, y]; if (Math.random() < .12) this.drops.push({ x, y: y + 10, r: rnd(3, 5), v: rnd(20, 60), w: 0 }); },
  tick(dt) {
    this.cloth(); this.back += dt;
    if (this.back > .5) { this.g.globalAlpha = .012; this.g.fillStyle = MIST; this.g.fillRect(0, 0, W, H); this.g.globalAlpha = 1; this.back = 0; }
    if (this.drops.length < W * H / 5200 && Math.random() < dt * 26) this.drops.push({ x: rnd(0, W), y: rnd(-10, this.sill()), r: rnd(1.4, 4.6), v: 0, w: rnd(.4, 7) });
    for (const d of this.drops) {
      d.w -= dt; if (d.w < 0 && d.r > 2.6) d.v = Math.min(150, d.v + dt * rnd(20, 130)); if (Math.random() < dt) d.v *= .3;
      if (d.v > 4) { const y0 = d.y; d.y += d.v * dt; d.x += Math.sin(d.y * .06 + d.r) * .25; this.cut(d.r * 1.5, .22, d.x, y0, d.x, d.y); } else d.r += dt * .05;
    }
    this.drops = this.drops.filter(d => d.y < this.sill() + 8);
  },
  draw() {
    const sill = this.sill();
    backdrop(g => {
      const a = g.createLinearGradient(0, 0, 0, sill); a.addColorStop(0, '#16213f'); a.addColorStop(.6, '#2c3b63'); a.addColorStop(1, '#54597f'); g.fillStyle = a; g.fillRect(0, 0, W, H);
      for (let i = 0, x = -10; x < W; i++) {
        const w = rnd(38, 80), h = rnd(sill * .24, sill * .62); g.fillStyle = i % 2 ? '#1c2747' : '#222f54'; g.fillRect(x, sill - h, w, h);
        for (let q = sill - h + 14; q < sill - 10; q += 17) for (let p = x + 8; p < x + w - 12; p += 14) if (Math.random() < .3) { g.fillStyle = any(['#ffd98a', '#ffe9b8', '#9ad1ff']); g.globalAlpha = rnd(.4, .9); g.fillRect(p, q, 7, 9); g.globalAlpha = 1; }
        x += w + rnd(-6, 8);
      }
      // street lights out of focus
      for (let i = 0; i < 26; i++) {
        const c = any(['255,190,90', '255,120,110', '140,210,255', '255,235,170']); g.globalAlpha = rnd(.16, .5); g.fillStyle = g.strokeStyle = `rgb(${c})`;
        g.beginPath(); g.arc(rnd(0, W), sill - rnd(0, sill * .34), rnd(7, 24), 0, 7); g.fill(); g.globalAlpha *= .8; g.lineWidth = 1.5; g.stroke();
      }
      g.globalAlpha = 1;
    });
    cx.strokeStyle = '#cfe2ff'; cx.lineWidth = 1.2; cx.globalAlpha = .28; cx.beginPath();
    for (let i = 0; i < W / 6; i++) { const q = (i * 137.5 + z * (620 + i % 5 * 90)) % (sill + 60) - 40, x = i * 61.8 % (W + 40); cx.moveTo(x, q); cx.lineTo(x - 5, q + 24); }
    cx.stroke(); cx.globalAlpha = 1;
    if (this.fog) { cx.save(); cx.globalAlpha = .46; cx.beginPath(); cx.rect(0, 0, W, sill); cx.clip(); cx.drawImage(this.fog, 0, 0, W, H); cx.restore(); }
    for (const d of this.drops) {
      const l = d.r * (1 + Math.min(1.2, d.v / 90)); fill('#0d1836aa', () => cx.ellipse(d.x, d.y, d.r, l, 0, 0, 7));
      fill('#dcecffcc', () => cx.ellipse(d.x, d.y + l * .32, d.r * .72, l * .5, 0, 0, 7)); dot(d.x - d.r * .3, d.y - l * .4, d.r * .28, '#fff');
    }
    // window frame, sill, a cup of something warm
    const bar = (c, x, y, w, h) => { cx.fillStyle = c; cx.fillRect(x, y, w, h); };
    bar('#6a4632', 0, 0, 12, sill); bar('#6a4632', W - 12, 0, 12, sill); bar('#0003', 12, 0, 4, sill); bar('#0003', W - 16, 0, 4, sill);
    bar(grad(sill - 8, H, '#a46f4b', '#5d3b2b'), 0, sill - 8, W, H); bar('#c88d63', 0, sill - 8, W, 7); bar(INK, 0, sill - 10, W, 2.5);
    const mx = W * .74, my = sill + 14;
    for (let i = 0; i < 3; i++) {
      const q = (z * .28 + i / 3) % 1; cx.globalAlpha = .34 * Math.sin(q * 3.14); cx.strokeStyle = '#fff'; cx.lineWidth = 5; cx.lineCap = 'round'; cx.beginPath();
      for (let k = 0; k < 6; k++) cx.lineTo(mx - 10 + i * 10 + Math.sin(q * 6 + k * .8 + i) * 5, my - 50 - q * 44 - k * 5);
      cx.stroke();
    }
    cx.globalAlpha = 1; cx.lineWidth = 3; cx.strokeStyle = INK; cx.beginPath(); cx.arc(mx + 25, my - 24, 11, -1.4, 1.4); cx.stroke();
    cx.beginPath(); cx.roundRect(mx - 24, my - 46, 48, 46, [4, 4, 15, 15]); cx.fillStyle = '#f4f0ff'; cx.fill(); cx.stroke(); fill('#7a4a2e', () => cx.ellipse(mx, my - 44, 20, 5, 0, 0, 7)); cx.stroke();
    const d = this.dog(); fill('#0005', () => cx.ellipse(d.x, d.y - 4, d.w * .42, d.w * .045, 0, 0, 7)); pup(d.x, d.y, d.w);
  },
};

/* ---------- 눈멍 ---------- */
const snow = {
  name: '눈멍', hint: '빈 곳은 바람, 코롱이는 눈 털기', sound: 'wind', flakes: [], wind: 0, pile: 0, shakeT: 0, puff: [],
  dog() { return { x: W * .36, y: H - Math.max(168, H * .205), w: clamp(W * .46, 150, 250) }; },
  tap(x, y) {
    const d = this.dog(), onDog = Math.abs(x - d.x) < d.w * .55 && y > d.y - d.w * .75 && y < d.y + 20;
    if (!onDog) { this.wind = clamp((x - W / 2) / W * 2, -1, 1) * 150 || 60; return; }
    if (this.pile < .05) return;
    for (let i = 0; i < 26; i++) this.puff.push({ x: d.x + rnd(-.4, .4) * d.w, y: d.y - d.w * rnd(.3, .6), vx: rnd(-110, 110), vy: rnd(-130, -20), r: rnd(2, 5), t: rnd(.5, 1.1) });
    this.pile = 0; this.shakeT = .6; say('푸르르');
  },
  tick(dt) {
    while (this.flakes.length < W * H / (calm ? 5200 : 2600)) this.flakes.push({ x: rnd(0, W), y: rnd(0, H), k: Math.random(), a: rnd(0, 7) });
    this.wind *= 1 - dt * .55; this.pile = Math.min(1, this.pile + dt / 55); this.shakeT = Math.max(0, this.shakeT - dt);
    for (const f of this.flakes) {
      f.y += (26 + 46 * f.k) * dt; f.x += (Math.sin(z * .8 + f.a) * 13 + this.wind + 5) * (.35 + f.k) * dt;
      if (f.y > H + 6) { f.y = -6; f.x = rnd(0, W); } if (f.x > W + 8) f.x = -8; else if (f.x < -8) f.x = W + 8;
    }
    for (const p of this.puff) { p.t -= dt; p.vy += 260 * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
    this.puff = this.puff.filter(p => p.t > 0);
  },
  draw() {
    const d = this.dog(), base = d.y;
    backdrop(g => {
      const a = g.createLinearGradient(0, 0, 0, base); a.addColorStop(0, '#1a2450'); a.addColorStop(.6, '#4d5a96'); a.addColorStop(1, '#a9a6d6'); g.fillStyle = a; g.fillRect(0, 0, W, H);
      const hill = (y, amp, c, ph) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W + 8; x += 8) g.lineTo(x, y + Math.sin(x / W * 5 + ph) * amp); g.lineTo(W, H); g.fill(); };
      hill(base - 190, 26, '#8f96cc', 1); hill(base - 120, 20, '#bcc3ea', 3.4);
      const n = Math.max(3, Math.round(W / 130));
      for (let i = 0; i < n; i++) {
        const x = (i + .5) * W / n + rnd(-16, 16), y = base - 92 + rnd(-12, 16), w = rnd(46, 62), h = w * .62;
        g.fillStyle = any(['#7b4b4b', '#5b5f8f', '#6b5a7e']); g.fillRect(x - w / 2, y - h, w, h);
        g.fillStyle = '#f7f9ff'; g.beginPath(); g.moveTo(x - w * .66, y - h + 4); g.quadraticCurveTo(x - 8, y - h - w * .5, x, y - h - w * .5); g.quadraticCurveTo(x + 8, y - h - w * .5, x + w * .66, y - h + 4); g.fill();
        g.fillStyle = '#ffd98a'; g.shadowColor = '#ffcf70'; g.shadowBlur = 14; g.fillRect(x - w * .3, y - h * .72, w * .2, h * .34); g.fillRect(x + w * .1, y - h * .72, w * .2, h * .34); g.shadowBlur = 0;
      }
      for (let i = 0; i < W / 60; i++) {
        const x = rnd(0, W), y = base - 62 + rnd(-8, 20), h = rnd(46, 84);
        for (let k = 0; k < 3; k++) { const w = h * (.34 - k * .07), q = y - k * h * .27; g.fillStyle = ['#c9d2f2', '#dde4fb', '#f3f6ff'][k]; g.beginPath(); g.moveTo(x - w, q); g.lineTo(x, q - h * .46); g.lineTo(x + w, q); g.fill(); }
      }
      hill(base - 46, 12, '#e9eeff', 5.2); const s = g.createLinearGradient(0, base - 20, 0, H); s.addColorStop(0, '#fbfcff'); s.addColorStop(1, '#bcc6ea'); g.fillStyle = s;
      g.beginPath(); g.moveTo(0, base - 12); g.quadraticCurveTo(W * .4, base - 30, W, base - 4); g.lineTo(W, H); g.lineTo(0, H); g.fill();
    });
    for (const f of this.flakes) if (f.k < .6) { cx.globalAlpha = .45 + f.k * .5; dot(f.x, f.y, .8 + f.k * 1.8, '#fff'); }
    cx.globalAlpha = 1; const x = d.x + (calm ? 0 : Math.sin(z * 60) * 6.4 * this.shakeT);
    fill('#5a679c44', () => cx.ellipse(d.x, d.y - 4, d.w * .44, d.w * .05, 0, 0, 7)); pup(x, d.y, d.w);
    if (this.pile > .03 && dog.naturalWidth) this.cap(x, d);
    for (const p of this.puff) { cx.globalAlpha = Math.min(1, p.t * 2); dot(p.x, p.y, p.r, '#fff'); }
    cx.globalAlpha = .9; for (const f of this.flakes) if (f.k >= .6) dot(f.x, f.y, 1.4 + (f.k - .6) * 7, '#fff');
    cx.globalAlpha = 1;
  },
  cap(x, d) { // snow on his head, along the real outline of the drawing
    if (!this.line) { // the first painted pixel of each column, as a share of the width
      const n = 100, h = Math.round(n * dog.naturalHeight / dog.naturalWidth), c = document.createElement('canvas'); c.width = n; c.height = h;
      const g = c.getContext('2d'); g.drawImage(dog, 0, 0, n, h); const px = g.getImageData(0, 0, n, h).data;
      this.line = []; for (let i = 7; i <= 50; i++) { let y = 0; while (y < h - 1 && px[(y * n + i) * 4 + 3] < 120) y++; this.line.push([i / n - .5, (h - y) / n]); }
    }
    const n = this.line.length - 1, t = this.pile * d.w * .085, up = (i, k) => Math.sin(i / n * Math.PI) ** .6 * t * k;
    cx.beginPath(); this.line.forEach(([a, b], i) => cx.lineTo(x + a * d.w, d.y - b * d.w + 3)); for (let i = n; i >= 0; i--) { const [a, b] = this.line[i]; cx.lineTo(x + a * d.w, d.y - b * d.w - up(i, 1 + Math.sin(i * .5) * .12)); }
    cx.closePath(); cx.fillStyle = '#fff'; cx.fill(); cx.strokeStyle = '#9fb0dc'; cx.lineWidth = 1.6; cx.lineJoin = 'round'; cx.stroke();
  },
};
const PLACES = { fire, rain, snow };

/* ---------- Korong thinks out loud now and then ---------- */
const THINK = {
  all: ['…', '방금 뭐 하려고 했더라', '아무것도 안 하는 중', '코가 간지럽다', '간식 생각 2초 했다', '내일 일은 내일 코롱이가', '지금 몇 시지. 됐다', '하품 나온다'],
  fire: ['발바닥 따뜻하다', '고구마 넣을걸', '장작은 좋겠다, 할 일이 있어서'],
  rain: ['안 나가길 잘했다', '빗방울 둘이 경주한다', '파전 냄새 안 나나'],
  wind: ['머리에 뭐가 쌓인다', '발 시려', '눈사람 친구 구함'],
};
let thinkT = 5, sayT = 0;
function say(s) {
  const d = scene.dog(), t = $('think'); t.hidden = false; t.textContent = s; t.style.animation = 'none'; void t.offsetWidth; t.style.animation = ''; sayT = 3.4;
  const half = t.offsetWidth / 2 + 10; t.style.left = clamp(d.x - d.w * .12, half, W - half) + 'px'; t.style.top = d.y - d.w * .62 - 16 + 'px';
}

/* ---------- controls ---------- */
let on = false, was = false, began = Date.now(), limit = 0, idle = 0, wake = null; // was: the sound was on when the time ran out
const hush = () => { document.body.classList.remove('still'); idle = 0; };
const seg = (box, items, cur, pick) => box.replaceChildren(...items.map(([v, label]) => {
  const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.setAttribute('aria-pressed', String(v === cur)); b.addEventListener('click', () => pick(v)); return b;
}));
function go(name) {
  if (name === 'tank') { location.href = '../kolong-arcade/#tank'; return; } // the fish live where they are caught
  if (!PLACES[name]) name = 'fire';
  scene = PLACES[name]; still = null; held = null; $('think').hidden = true; thinkT = 4; $('hint').textContent = scene.hint; history.replaceState(null, '', '#' + name);
  seg($('places'), [...Object.entries(PLACES).map(([k, p]) => [k, p.name]), ['tank', '물멍']], name, go); if (on) ambient(scene.sound);
}
function until(min) { limit = min; began = Date.now(); seg($('until'), [[0, '끝없이'], [10, '10분만'], [30, '30분만']], min, until); }
function sound(v) { on = v; if (v) unlock(); ambient(v ? scene.sound : 'none'); $('sound').textContent = v ? '소리 끄기' : '소리 켜기'; $('sound').setAttribute('aria-pressed', String(v)); }
$('sound').addEventListener('click', () => sound(!on));
$('more').addEventListener('click', () => { $('dark').hidden = true; until(limit); if (was) sound(true); });
async function keepAwake() {
  if (wake || document.hidden) return;
  try { wake = await navigator.wakeLock.request('screen'); wake.addEventListener('release', () => { wake = null; }); } catch (e) { wake = null; }
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) keepAwake(); });
cv.addEventListener('pointerdown', e => { held = e.pointerId; try { cv.setPointerCapture(e.pointerId); } catch (x) { /* the pointer already left */ } scene.tap(e.clientX, e.clientY); keepAwake(); });
cv.addEventListener('pointermove', e => { if (held === e.pointerId) scene.drag?.(e.clientX, e.clientY); });
for (const t of ['pointerup', 'pointercancel']) cv.addEventListener(t, () => { held = null; });
for (const t of ['pointerdown', 'keydown', 'focusin']) document.addEventListener(t, hush);

function size() { W = innerWidth; H = innerHeight; const d = Math.min(2, devicePixelRatio || 1); cv.width = Math.round(W * d); cv.height = Math.round(H * d); still = null; }
addEventListener('resize', size);
let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame); const dt = clamp((now - last) / 1000, 0, .05); last = now; if (document.hidden || !$('dark').hidden) return;
  z += dt; cx.setTransform(cv.width / W, 0, 0, cv.width / W, 0, 0); scene.tick(dt); scene.draw();
  idle += dt; if (idle > 6) document.body.classList.add('still');
  if (sayT > 0 && (sayT -= dt) <= 0) $('think').hidden = true;
  thinkT -= dt; if (thinkT <= 0) { thinkT = rnd(16, 34); say(any([...THINK.all, ...THINK[scene.sound]])); }
  const min = Math.floor((Date.now() - began) / 60000); $('since').textContent = limit ? `${limit - min}분 남음` : min ? `${min}분째 멍` : '';
  if (limit && min >= limit) { was = on; sound(false); wake?.release?.(); $('dark').hidden = false; }
}
size(); until(0); go(location.hash.slice(1)); requestAnimationFrame(frame);
window.meong = { get scene() { return scene; }, skip: m => { began -= m * 60000; }, say }; // for tests and the console
