/* Offline checks for the handbell foundry: peak, clipping, pitch, mix headroom. */
import fs from "fs";
import vm from "vm";

const src = fs.readFileSync(new URL("../src/handbells.js", import.meta.url), "utf8");
const ctx = { console };
vm.createContext(ctx);
vm.runInContext(src + "\nthis.HandbellFoundry = HandbellFoundry;", ctx);
const F = ctx.HandbellFoundry;
const RATE = F.RATE;

function stats(buf) {
  let peak = 0, sum = 0, nan = 0, clip = 0;
  for (let i = 0; i < buf.length; i++) {
    const v = buf[i];
    if (!Number.isFinite(v)) nan++;
    const a = Math.abs(v);
    if (a > peak) peak = a;
    if (a >= 0.99) clip++;
    sum += v * v;
  }
  return { peak, rms: Math.sqrt(sum / buf.length), nan, clip };
}

function pitchHz(samples, sr, expect) {
  const n = Math.min(samples.length, Math.floor(sr * 0.25));
  const minLag = Math.max(2, Math.floor(sr / (expect * 1.12)));
  const maxLag = Math.floor(sr / (expect * 0.89));
  let bestLag = minLag, best = -Infinity;
  const start = Math.floor(sr * 0.03);
  const span = Math.min(n, samples.length - start - maxLag - 1);
  for (let lag = minLag; lag <= maxLag; lag++) {
    let corr = 0;
    for (let i = 0; i < span; i++) corr += samples[start + i] * samples[start + i + lag];
    if (corr > best) { best = corr; bestLag = lag; }
  }
  return sr / bestLag;
}

function bandEnergy(buf, sr, freq, bw = 8) {
  const n = Math.min(buf.length, sr);
  let re = 0, im = 0;
  for (let i = 0; i < n; i++) {
    const w = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / (n - 1));
    const a = 2 * Math.PI * freq * i / sr;
    re += buf[i] * w * Math.cos(a);
    im += buf[i] * w * Math.sin(a);
  }
  return re * re + im * im;
}

function panGains(midi) {
  const pan = ((midi - F.LOW) / (F.HIGH - F.LOW) - 0.5) * 1.28;
  const a = (pan + 1) * Math.PI / 4;
  return [Math.cos(a), Math.sin(a)];
}

const failures = [];
const bells = {};
const cache = {};
for (const midi of [48, 55, 60, 64, 67, 72, 84]) {
  const t0 = Date.now();
  const buf = F.castHandbell(midi, RATE);
  cache[midi] = buf;
  const s = stats(buf);
  const expect = 440 * 2 ** ((midi - 69) / 12);
  const hz = pitchHz(buf, RATE, expect);
  const cents = 1200 * Math.log2(hz / expect);
  const prime = bandEnergy(buf, RATE, expect);
  const hum = bandEnergy(buf, RATE, expect / 2);
  bells[midi] = { ...s, seconds: buf.length / RATE, hz, expect, cents, humToPrime: hum / prime, castMs: Date.now() - t0 };
  if (s.nan) failures.push(`NaN in bell ${midi}`);
  if (s.clip) failures.push(`clipping in bell ${midi}`);
  if (s.peak < 0.5 || s.peak > 0.8) failures.push(`peak ${s.peak} for bell ${midi}`);
  if (Math.abs(cents) > 40) failures.push(`pitch ${cents.toFixed(1)} cents for bell ${midi}`);
  if (hum / prime > 0.45) failures.push(`hum too strong on bell ${midi}: ${ (hum / prime).toFixed(3) }`);
}

const hall = F.placeHall(RATE);
const hallStats = [stats(hall[0]), stats(hall[1])];
if (hallStats.some(s => s.nan || s.peak === 0)) failures.push("hall impulse invalid");

// Mix Jingle Bells opening the way the concert engine does, without the browser compressor.
const seconds = 8, n = Math.floor(RATE * seconds);
const left = new Float64Array(n), right = new Float64Array(n);
const strike = (midi, at, vel) => {
  const buf = cache[midi] || (cache[midi] = F.castHandbell(midi, RATE));
  const [L, R] = panGains(midi);
  const i0 = Math.floor(at * RATE);
  for (let i = 0; i < buf.length && i0 + i < n; i++) {
    left[i0 + i] += buf[i] * vel * L;
    right[i0 + i] += buf[i] * vel * R;
  }
};
["C3", "G3", "C4", "E4"].forEach((name, k) => {
  const midi = { C3: 48, G3: 55, C4: 60, E4: 64 }[name];
  strike(midi, 0.05 + k * 0.052, 0.26);
});
const melody = [["E4", 1], ["E4", 1], ["E4", 2], ["E4", 1], ["E4", 1], ["E4", 2], ["E4", 1], ["G4", 1], ["C4", 1.5], ["D4", 0.5], ["E4", 4]];
const midiOf = { C4: 60, D4: 62, E4: 64, G4: 67 };
let t = 0.05;
const spb = 60 / 144;
for (const [name, beats] of melody) {
  strike(midiOf[name], t, 0.74);
  t += beats * spb;
}
const mix = new Float64Array(n * 2);
for (let i = 0; i < n; i++) { mix[i] = left[i] * 0.84 * 0.92; mix[n + i] = right[i] * 0.84 * 0.92; }
const mixStats = stats(mix);
if (mixStats.nan) failures.push("NaN in mix");
if (mixStats.clip) failures.push("clipping in mix");
if (mixStats.peak > 0.98) failures.push(`mix peak too high: ${mixStats.peak}`);
if (mixStats.peak < 0.12) failures.push(`mix too quiet: ${mixStats.peak}`);

// All 37 bells cast, and every carol note exists in C3–C6
const concert = fs.readFileSync(new URL("../src/concert.js", import.meta.url), "utf8");
const names = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
const midi = name => (parseInt(name.slice(-1), 10) + 1) * 12 + names.indexOf(name.slice(0, -1));
const used = [...concert.matchAll(/\["([A-G]#?\d)"/g)].map(m => m[1]);
for (const name of new Set(used)) {
  const m = midi(name);
  if (m < F.LOW || m > F.HIGH) failures.push(`note ${name} outside C3–C6`);
}
const tAll = Date.now();
for (let m = F.LOW; m <= F.HIGH; m++) F.castHandbell(m, RATE);
const castAllMs = Date.now() - tAll;

const report = { ok: failures.length === 0, failures, bells, hall: hallStats, mix: mixStats, castAllMs, notes: [...new Set(used)].length };
console.log(JSON.stringify(report, null, 2));
process.exit(report.ok ? 0 : 1);
