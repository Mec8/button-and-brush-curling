// Synthesized rink sound: granite rumble, the clack of a takeout, brush
// hiss while sweeping, and a little crowd when an end is stolen. No files.
let ctx = null, master = null, rumbleGain = null, brushGain = null, muted = false;
function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = muted ? 0 : 0.55;
    master.connect(ctx.destination);
    const noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const loop = (type, freq, q) => {
      const src = ctx.createBufferSource(); src.buffer = noise; src.loop = true;
      const filter = ctx.createBiquadFilter(); filter.type = type; filter.frequency.value = freq; filter.Q.value = q;
      const gain = ctx.createGain(); gain.gain.value = 0;
      src.connect(filter); filter.connect(gain); gain.connect(master); src.start();
      return gain;
    };
    rumbleGain = loop('lowpass', 220, 0.6);
    brushGain = loop('bandpass', 2600, 0.8);
    return true;
  } catch { return false; }
}
export function setMuted(value) {
  muted = value;
  if (master) master.gain.value = muted ? 0 : 0.55;
}
export function isMuted() { return muted; }
export function unlockAudio() { ensureAudio(); }
// Called every frame with the running stone's speed and the brush state.
export function slideSound(speed, sweeping) {
  if (!ctx) return;
  const t = ctx.currentTime;
  rumbleGain.gain.setTargetAtTime(Math.min(0.34, speed / 1400), t, 0.08);
  brushGain.gain.setTargetAtTime(sweeping ? 0.16 : 0, t, 0.05);
}
export function clack(force) {
  if (!ensureAudio()) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator(); osc.type = 'sine';
  osc.frequency.setValueAtTime(1900 + Math.min(900, force * 3), t);
  osc.frequency.exponentialRampToValueAtTime(640, t + 0.07);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(Math.min(0.5, 0.12 + force / 420), t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
  osc.connect(gain); gain.connect(master); osc.start(t); osc.stop(t + 0.12);
}
export function releaseWhoosh() {
  if (!ensureAudio()) return;
  const t = ctx.currentTime;
  brushGain.gain.cancelScheduledValues(t);
  brushGain.gain.setValueAtTime(0.22, t);
  brushGain.gain.exponentialRampToValueAtTime(0.001, t + 0.4);
}
function note(freq, at, dur, vol) {
  const osc = ctx.createOscillator(); osc.type = 'triangle'; osc.frequency.value = freq;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(vol, at);
  gain.gain.exponentialRampToValueAtTime(0.001, at + dur);
  osc.connect(gain); gain.connect(master); osc.start(at); osc.stop(at + dur);
}
export function endChime(points, good) {
  if (!ensureAudio()) return;
  const t = ctx.currentTime + 0.05;
  const scale = good ? [523, 659, 784, 1046] : [392, 330, 262];
  scale.slice(0, Math.max(2, Math.min(4, points + 1))).forEach((f, i) => note(f, t + i * 0.13, 0.5, 0.16));
}
export function clickSound() { if (ensureAudio()) note(880, ctx.currentTime, 0.08, 0.08); }
