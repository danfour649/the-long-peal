/* ---------- Handbell foundry ----------
   Each of the 37 bells (C3–C6) is cast once into a buffer, then only ever replayed.

   A handbell is not a small church bell. Its maker tunes two modes: the fundamental,
   which names the bell, and the next one up, set a twelfth above it (three times the
   frequency). There is no hum note an octave below and no minor-third tierce, which is
   why handbells can play major chords sweetly. The rim also pumps air at twice the
   frequency of each tuned mode, adding a second and a sixth harmonic that fade twice
   as fast. (Rossing & Sathoff, "Modes of vibration and sound radiation from tuned
   handbells", J. Acoust. Soc. Am. 68, 1980.) A few faint untuned modes give the
   bronze edge to the strike and are gone in a fraction of a second.

   Decay times, balance and the hall are voiced for this page. No recordings. */
const HandbellFoundry = (() => {
  const RATE = 48000, LOW = 48, HIGH = 84;                 // MIDI C3 .. C6

  function dice(seed) {
    let a = seed >>> 0;
    return () => {
      a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  // A decaying sine, by recurrence. Stops once it is 100 dB down.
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

  // How strongly the ear hears a frequency (the standard A curve, as a gain).
  function ear(f) {
    const q = f * f;
    return 1.2589 * 12194 ** 2 * q * q / ((q + 20.6 ** 2) * Math.sqrt((q + 107.7 ** 2) * (q + 737.9 ** 2)) * (q + 12194 ** 2));
  }

  function castHandbell(midi, sr = RATE) {
    const f0 = 440 * Math.pow(2, (midi - 69) / 12);
    const u = (midi - LOW) / (HIGH - LOW);                 // 0 = C3, 1 = C6
    const rnd = dice(9001 + midi * 97);
    const ring = 9.5 * Math.pow(0.42, u);                  // seconds for the fundamental to fall 60 dB
    const len = Math.floor(sr * (5.6 - 2.0 * u));
    const s = new Float64Array(len);
    // No casting is perfectly round, so each tuned mode is a pair a fraction of a
    // hertz apart. That slow beat is the warmth in a sustained bell.
    const warble = 0.28 + 0.35 * u + 0.2 * rnd(), shimmer = 0.7 + 0.6 * rnd();
    const twelfth = 0.50 - 0.27 * u, octave = 0.34 - 0.16 * u;
    // frequency, loudness, seconds to fall 60 dB
    const partials = [
      [f0, 1.00, ring],                                    // fundamental, the named pitch
      [f0 + warble, 0.13, ring * 0.92],
      [f0 * 2, octave, ring * 0.5],                        // radiated at twice the fundamental
      [f0 * 3, twelfth, ring * 0.46],                      // the tuned twelfth
      [f0 * 3 + shimmer, twelfth * 0.22, ring * 0.42],
      [f0 * 6, 0.055 - 0.02 * u, ring * 0.2],              // radiated at twice the twelfth
      [f0 * 5.43, 0.030, 0.42 - 0.2 * u],                  // untuned modes: the strike only
      [f0 * 7.61, 0.022, 0.26 - 0.12 * u],
      [f0 * 9.87, 0.014, 0.16 - 0.07 * u]
    ];
    let loud = 0;
    for (const [f, amp, t60] of partials) {
      addPartial(s, sr, f, amp, t60, rnd() * Math.PI * 2);
      if (t60 > 0.5) loud += (amp * ear(f)) ** 2;
    }
    // The clapper's leather pad: a few milliseconds of soft, band-limited knock.
    const lo = Math.exp(-2 * Math.PI * (700 + 1500 * u) / sr);
    const hi = Math.exp(-2 * Math.PI * (2600 + 2600 * u) / sr);
    let a = 0, b = 0;
    const knock = Math.floor(sr * 0.03), tau = sr * (0.0050 - 0.0020 * u);
    for (let n = 0; n < knock; n++) {
      const x = (rnd() * 2 - 1) * Math.exp(-n / tau);
      a = a * hi + x * (1 - hi);
      b = b * lo + a * (1 - lo);
      s[n] += (a - b) * 0.42;
    }
    // Soft shoulders: a 2 ms rise, and the last stretch faded so no ring stops short.
    const rise = Math.floor(sr * (0.0026 - 0.0010 * u)), fade = Math.floor(len * 0.4);
    for (let n = 0; n < rise; n++) s[n] *= 0.5 - 0.5 * Math.cos(Math.PI * n / rise);
    for (let n = 0; n < fade; n++) s[len - 1 - n] *= 0.5 - 0.5 * Math.cos(Math.PI * n / fade);
    // Lean toward equal loudness across the choir, so basses carry and trebles
    // do not shout, but never past the headroom.
    let peak = 1e-9;
    for (let n = 0; n < len; n++) peak = Math.max(peak, Math.abs(s[n]));
    const g = Math.min(0.78 / peak, 0.40 * Math.pow(0.8 / Math.sqrt(loud), 0.6));
    const out = new Float32Array(len);
    for (let n = 0; n < len; n++) out[n] = s[n] * g;
    return out;
  }

  /* A stone parish church, two decorrelated channels: a short gap, a handful of early
     reflections, then a tail whose highs die first. Each channel has unit energy. */
  function placeHall(sr = RATE) {
    const seconds = 2.4, n = Math.floor(sr * seconds), gap = 0.016, out = [];
    // band edges in Hz and seconds to fall 60 dB
    const bands = [[320, 2.5], [1100, 2.6], [2800, 2.1], [5600, 1.45], [9000, 0.8]];
    const early = [[0.019, 0.60], [0.026, 0.48], [0.034, 0.42], [0.043, 0.36], [0.057, 0.30], [0.071, 0.24]];
    for (let c = 0; c < 2; c++) {
      const rnd = dice(1730 + c * 19), h = new Float32Array(n);
      const k = bands.map(([f]) => 1 - Math.exp(-2 * Math.PI * f / sr));
      const fall = bands.map(([, t]) => Math.pow(10, -3 / (t * sr)));
      const lp = bands.map(() => 0), env = bands.map(() => 1);
      const from = Math.floor(gap * sr);
      let dc = 0;
      for (let i = from; i < n; i++) {
        const x = rnd() * 2 - 1;
        let below = 0, y = 0;
        for (let j = 0; j < bands.length; j++) {
          lp[j] += k[j] * (x - lp[j]);
          y += (lp[j] - below) * env[j];                   // the slice between two edges
          below = lp[j];
          env[j] *= fall[j];
        }
        dc += 0.012 * (y - dc);                            // nothing below about 90 Hz
        h[i] = (y - dc) * (1 - Math.exp(-(i - from) / (0.022 * sr)));
      }
      for (const [at, g] of early) {
        const i = Math.floor(sr * at * (1 + (c ? 0.06 : -0.04) + (rnd() - 0.5) * 0.05));
        const sign = rnd() < 0.5 ? -1 : 1;
        for (let j = 0; j < 40; j++) h[i + j] += sign * g * 0.5 * Math.sin(Math.PI * (j + 0.5) / 40) * (0.75 + 0.5 * rnd());
      }
      const tail = Math.floor(sr * 0.25);
      for (let i = 0; i < tail; i++) h[n - 1 - i] *= i / tail;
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
