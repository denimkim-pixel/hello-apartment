// 효과음 — 사용자가 누른 직후에만 재생 (브라우저 정책)
let ctx = null;
function ac() {
  try { ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume(); return ctx; } catch { return null; }
}

// 영수증 프린터 "지지직"
export function printerSound(ms = 2000, steps = 22) {
  const a = ac(); if (!a) return;
  const len = Math.floor(a.sampleRate * 0.05);
  const buf = a.createBuffer(1, len, a.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const t0 = a.currentTime;
  for (let k = 0; k < steps; k++) {
    const src = a.createBufferSource(); src.buffer = buf;
    const bp = a.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2400 + Math.random() * 900; bp.Q.value = 3;
    const g = a.createGain(); g.gain.value = 0.18;
    src.connect(bp).connect(g).connect(a.destination);
    src.start(t0 + (k * ms) / steps / 1000);
  }
  // 마지막 "틱" (용지 컷)
  const o = a.createOscillator(), g = a.createGain();
  o.frequency.value = 900; g.gain.setValueAtTime(0.12, t0 + ms / 1000); g.gain.exponentialRampToValueAtTime(0.001, t0 + ms / 1000 + 0.08);
  o.connect(g).connect(a.destination); o.start(t0 + ms / 1000); o.stop(t0 + ms / 1000 + 0.1);
}

export function popSound() {
  const a = ac(); if (!a) return;
  const o = a.createOscillator(), g = a.createGain(), t = a.currentTime;
  o.type = 'sine'; o.frequency.setValueAtTime(520, t); o.frequency.exponentialRampToValueAtTime(880, t + 0.08);
  g.gain.setValueAtTime(0.15, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
  o.connect(g).connect(a.destination); o.start(t); o.stop(t + 0.16);
}
