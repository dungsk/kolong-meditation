// Sounds made on the spot with WebAudio: no audio files to download or license.
// bell(): a soft singing-bowl tone.  ambient(kind): looping filtered noise ('rain' | 'wave' | 'fire' | 'wind' | 'train' | 'none').
// crackle(): wood popping, heard only while 'fire' plays.
let ctx = null, amb = null;
const ac = () => {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
};

export function bell(vol = 0.35) {
  const c = ac(), t = c.currentTime, out = c.createGain();
  out.gain.value = vol; out.connect(c.destination);
  // a few partials of a bowl, the high ones fade first
  for (const [f, g, d] of [[432, 1, 6], [864.6, .45, 4], [1296.8, .25, 3], [2161, .12, 2]]) {
    const o = c.createOscillator(), e = c.createGain();
    o.type = 'sine'; o.frequency.value = f;
    e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(g, t + 0.01); e.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(e).connect(out); o.start(t); o.stop(t + d + 0.1);
  }
}

function noise(c) {
  const b = c.createBuffer(1, c.sampleRate * 3, c.sampleRate), d = b.getChannelData(0);
  let last = 0;
  for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = w * 0.6 + last * 3; } // white + a little brown
  const s = c.createBufferSource(); s.buffer = b; s.loop = true; return s;
}
export function ambient(kind) {
  if (amb) { const a = amb; amb = null; a.g.gain.setTargetAtTime(0, ctx.currentTime, 0.4); setTimeout(() => a.stop(), 1500); }
  if (!kind || kind === 'none') return;
  const c = ac(), src = noise(c), f = c.createBiquadFilter(), g = c.createGain(), nodes = [src];
  g.gain.value = 0; g.connect(c.destination);
  if (kind === 'rain') {
    f.type = 'bandpass'; f.frequency.value = 1400; f.Q.value = 0.5;
    src.connect(f).connect(g); g.gain.setTargetAtTime(0.22, c.currentTime, 1);
  } else if (kind === 'fire') { // the low breath of a fire
    f.type = 'lowpass'; f.frequency.value = 260;
    src.connect(f).connect(g); g.gain.setTargetAtTime(0.5, c.currentTime, 1);
  } else if (kind === 'train') { // the floor of a carriage
    f.type = 'lowpass'; f.frequency.value = 150;
    src.connect(f).connect(g); g.gain.setTargetAtTime(0.75, c.currentTime, 1);
  } else if (kind === 'wind') { // a narrow band that wanders up and down
    f.type = 'bandpass'; f.frequency.value = 420; f.Q.value = 2.2;
    const lfo = c.createOscillator(), depth = c.createGain(); lfo.frequency.value = 0.07; depth.gain.value = 190;
    lfo.connect(depth).connect(f.frequency); lfo.start(); nodes.push(lfo);
    src.connect(f).connect(g); g.gain.setTargetAtTime(0.3, c.currentTime, 1.5);
  } else { // waves: low noise whose loudness rises and falls every ~9 seconds
    f.type = 'lowpass'; f.frequency.value = 520;
    const swell = c.createGain(), lfo = c.createOscillator(), depth = c.createGain();
    swell.gain.value = 0.5; lfo.frequency.value = 0.11; depth.gain.value = 0.45;
    lfo.connect(depth).connect(swell.gain); lfo.start(); nodes.push(lfo);
    src.connect(f).connect(swell).connect(g); g.gain.setTargetAtTime(0.5, c.currentTime, 1.5);
  }
  src.start();
  amb = { g, kind, stop: () => nodes.forEach(n => { try { n.stop(); } catch (e) {} }) };
}
let pop = null; // a few hundredths of a second of noise that dies at once
export function crackle(n = 1) {
  if (!amb || amb.kind !== 'fire') return;
  const c = ctx;
  if (!pop) { pop = c.createBuffer(1, c.sampleRate * 0.05, c.sampleRate); const d = pop.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 5; }
  for (let i = 0; i < n; i++) {
    const s = c.createBufferSource(), f = c.createBiquadFilter(), v = c.createGain(); s.buffer = pop; s.playbackRate.value = 0.5 + Math.random();
    f.type = 'bandpass'; f.frequency.value = 900 + Math.random() * 2600; v.gain.value = 0.25 + Math.random() * 0.5;
    s.connect(f).connect(v).connect(c.destination); s.start(c.currentTime + i * 0.06 + Math.random() * 0.05);
  }
}
// two soft knocks as the wheels cross a joint in the rail, heard only while 'train' plays
export function clack() {
  if (!amb || amb.kind !== 'train') return;
  const c = ctx;
  for (const d of [0, .17]) { const t = c.currentTime + d, o = c.createOscillator(), v = c.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(52, t + .09); v.gain.setValueAtTime(d ? .16 : .24, t); v.gain.exponentialRampToValueAtTime(.001, t + .15); o.connect(v).connect(c.destination); o.start(t); o.stop(t + .17); }
}
export const unlock = () => ac(); // call from a tap: browsers start audio only after one
