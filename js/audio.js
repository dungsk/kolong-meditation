// Sounds made on the spot with WebAudio: no audio files to download or license.
// bell(): a soft singing-bowl tone.  ambient(kind): looping filtered noise ('rain' | 'wave' | 'none').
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
  } else { // waves: low noise whose loudness rises and falls every ~9 seconds
    f.type = 'lowpass'; f.frequency.value = 520;
    const swell = c.createGain(), lfo = c.createOscillator(), depth = c.createGain();
    swell.gain.value = 0.5; lfo.frequency.value = 0.11; depth.gain.value = 0.45;
    lfo.connect(depth).connect(swell.gain); lfo.start(); nodes.push(lfo);
    src.connect(f).connect(swell).connect(g); g.gain.setTargetAtTime(0.5, c.currentTime, 1.5);
  }
  src.start();
  amb = { g, stop: () => nodes.forEach(n => { try { n.stop(); } catch (e) {} }) };
}
export const unlock = () => ac(); // call from a tap: browsers start audio only after one
