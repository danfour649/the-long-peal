/* ---------- Handbell foundry ----------
   Each of the 37 bells (C3–C6) is cast once into a buffer: a tuned prime, a quieter
   hum an octave below, harmonic upper partials, a light pair-beat, and a short
   clapper strike. Low bells ring longer; trebles die sooner, the way real
   handbells do. A stereo hall impulse is built the same way — early reflections,
   then a darkening tail. No recordings. */
const HandbellFoundry = (() => {
  const RATE = 44100, LOW = 48, HIGH = 84;                 // MIDI C3 .. C6

  function dice(seed) {
    let a = seed >>> 0;
    return () => {
      a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  function addPartial(s, sr, freq, amp, t60, phase) {
    if (freq < 20 || freq > sr * 0.45 || amp < 1e-5) return;
    const w = 2 * Math.PI * freq / sr;
    const decay = Math.pow(10, -3 / (t60 * sr));
    const c1 = 2 * decay * Math.cos(w), c2 = decay * decay;
    const stop = Math.min(s.length, Math.max(1, Math.floor(Math.log(1e-5 / amp) / Math.log(decay))));
    let y1 = amp * Math.sin(phase);
    let y2 = amp * Math.sin(phase - w) / decay;
    for (let n = 0; n < stop; n++) {
      s[n] += y1;
      const y = c1 * y1 - c2 * y2;
      y2 = y1; y1 = y;
    }
  }

  function castHandbell(midi, sr = RATE) {
    const f0 = 440 * Math.pow(2, (midi - 69) / 12);
    const u = (midi - LOW) / (HIGH - LOW);                 // 0 = C3, 1 = C6
    const rnd = dice(9001 + midi * 97);
    const ring = 1.28 - 0.64 * u;
    const len = Math.floor(sr * Math.min(5.4, 1.55 + 3.7 * ring));
    const s = new Float64Array(len);
    const hum = 0.15 - 0.05 * u;                                  // present, but the prime still names the pitch
    const bright = 0.78 + 0.34 * u;
    // ratio to the strike pitch, loudness, seconds to fall 60 dB at mid size
    const partials = [
      [0.500, hum, 5.8],                                   // hum
      [1.000, 1.00, 3.85],                                 // prime — the named pitch
      [1.0024, 0.16, 4.3],                                 // slow pair, gentle shimmer
      [1.189, 0.055 * bright, 1.65],                       // tierce, kept quiet so the bell stays sweet
      [1.498, 0.080 * bright, 1.45],                       // quint
      [2.000, 0.320 * bright, 2.25],                       // nominal
      [2.007, 0.090, 2.70],
      [2.997, 0.130 * bright, 1.15],
      [4.012, 0.055 * bright, 0.72],
      [5.030, 0.032 * bright, 0.46],
      [6.070, 0.018 * bright, 0.30],
      [8.110, 0.010 * bright, 0.18]
    ];
    for (const [ratio, amp, t60] of partials) {
      const f = f0 * ratio * (1 + (rnd() - 0.5) * 0.0007);
      const T = t60 * ring * (0.94 + rnd() * 0.12);
      addPartial(s, sr, f, amp, T, rnd() * Math.PI * 2);
    }
    // leather-and-bronze clapper: a few milliseconds of filtered strike
    const lo = Math.exp(-2 * Math.PI * (1800 + 2200 * u) / sr);
    const hi = Math.exp(-2 * Math.PI * (5200 + 2800 * u) / sr);
    let a = 0, b = 0;
    const clickN = Math.floor(sr * 0.03), clickTau = sr * (0.0055 - 0.002 * u);
    for (let n = 0; n < clickN; n++) {
      const x = (rnd() * 2 - 1) * Math.exp(-n / clickTau);
      a = a * hi + x * (1 - hi);
      b = b * lo + a * (1 - lo);
      s[n] += (a - b) * (0.55 + 0.2 * u);
    }
    const attack = Math.floor(sr * 0.0022), tail = Math.floor(sr * 0.12);
    for (let n = 0; n < attack; n++) s[n] *= 0.5 - 0.5 * Math.cos(Math.PI * n / attack);
    for (let n = 0; n < tail; n++) s[len - 1 - n] *= 0.5 - 0.5 * Math.cos(Math.PI * n / tail);
    let peak = 1e-9;
    for (let n = 0; n < len; n++) peak = Math.max(peak, Math.abs(s[n]));
    const out = new Float32Array(len), g = 0.68 / peak;
    for (let n = 0; n < len; n++) out[n] = s[n] * g;
    return out;
  }

  function placeHall(sr = RATE) {
    const seconds = 2.15, n = Math.floor(sr * seconds), out = [];
    const taps = [[0.011, 0.42], [0.019, 0.33], [0.029, 0.27], [0.041, 0.20], [0.063, 0.14], [0.089, 0.09]];
    for (let c = 0; c < 2; c++) {
      const rnd = dice(1730 + c * 19), h = new Float32Array(n);
      let lp = 0, dc = 0;
      for (let i = 0; i < n; i++) {
        const t = i / sr;
        const bright = 0.16 + 0.52 * Math.exp(-t * 2.4);
        const k = Math.exp(-2 * Math.PI * (1800 + 5200 * bright) / sr);
        lp = lp * k + (rnd() * 2 - 1) * (1 - k);
        dc = dc * 0.995 + lp * 0.005;
        const grow = 1 - Math.exp(-t / 0.018);
        h[i] = (lp - dc) * grow * Math.pow(10, -3 * t / 1.55);
      }
      for (const [at, g] of taps) {
        const i = Math.floor(sr * at * (1 + (c ? 0.045 : -0.03) + (rnd() - 0.5) * 0.04));
        for (let j = 0; j < 56 && i + j < n; j++) h[i + j] += (c ? -1 : 1) * g * (rnd() * 2 - 1) * Math.exp(-j / 10);
      }
      let e = 0;
      for (let i = 0; i < n; i++) e += h[i] * h[i];
      const norm = 1 / Math.sqrt(e);
      for (let i = 0; i < n; i++) h[i] *= norm;
      out.push(h);
    }
    return out;
  }

  return { RATE, LOW, HIGH, castHandbell, placeHall };
})();
