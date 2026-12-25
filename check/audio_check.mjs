/* Offline checks for the handbell foundry: level, pitch, decay and hall impulse. */
import fs from "fs";
import vm from "vm";

const src = fs.readFileSync(new URL("../src/handbells.js", import.meta.url), "utf8");
const ctx = { Math };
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
  const correlations = [];
  const start = Math.floor(sr * 0.03);
  const span = Math.min(n, samples.length - start - maxLag - 1);
  for (let lag = minLag; lag <= maxLag; lag++) {
    let corr = 0;
    for (let i = 0; i < span; i++) corr += samples[start + i] * samples[start + i + lag];
    correlations[lag] = corr;
    if (corr > best) { best = corr; bestLag = lag; }
  }
  // Interpolate around the peak. A whole sample at C6 is about 41 cents.
  if (bestLag === minLag || bestLag === maxLag) return sr / bestLag;
  const before = correlations[bestLag - 1], after = correlations[bestLag + 1];
  const offset = 0.5 * (before - after) / (before - 2 * best + after);
  return sr / (bestLag + offset);
}

function bandEnergy(buf, sr, freq) {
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

const failures = [];
const bells = {};
for (let midi = F.LOW; midi <= F.HIGH; midi++) {
  const t0 = Date.now();
  const buf = F.castHandbell(midi, RATE);
  const castMs = Date.now() - t0;
  const s = stats(buf);
  const expect = 440 * 2 ** ((midi - 69) / 12);
  const hz = pitchHz(buf, RATE, expect);
  const cents = 1200 * Math.log2(hz / expect);
  const prime = bandEnergy(buf, RATE, expect);
  const twelfth = bandEnergy(buf, RATE, expect * 3), octave = bandEnergy(buf, RATE, expect * 2);
  // A church bell's hum, minor-third tierce and quint have no place in a handbell.
  const foreign = Math.max(...[0.5, 1.189, 1.5].map(r => bandEnergy(buf, RATE, expect * r)));
  const db = x => +(10 * Math.log10(x / prime)).toFixed(1);
  bells[midi] = { ...s, seconds: buf.length / RATE, hz, expect, cents, twelfthDb: db(twelfth), octaveDb: db(octave), foreignDb: db(foreign), castMs };
  if (buf[0] !== 0 || buf.at(-1) !== 0) failures.push(`abrupt attack or cutoff in bell ${midi}`);
  if (s.nan) failures.push(`NaN in bell ${midi}`);
  if (s.clip) failures.push(`clipping in bell ${midi}`);
  if (s.peak < 0.4 || s.peak > 0.8) failures.push(`peak ${s.peak} for bell ${midi}`);
  if (!Number.isFinite(cents) || Math.abs(cents) > 10) failures.push(`pitch ${cents.toFixed(1)} cents for bell ${midi}`);
  if (db(foreign) > -40) failures.push(`church-bell partial at ${db(foreign)} dB on bell ${midi}`);
  if (db(twelfth) > -3 || db(twelfth) < -24) failures.push(`twelfth at ${db(twelfth)} dB on bell ${midi}`);
  if (db(octave) > -6 || db(octave) < -26) failures.push(`octave at ${db(octave)} dB on bell ${midi}`);
  // It must have rung itself out, not been cut short.
  const end = stats(buf.subarray(buf.length - Math.floor(RATE * 0.05)));
  if (end.peak > s.peak * 0.01) failures.push(`bell ${midi} is cut off while ringing`);
}

if (bells[F.LOW].seconds <= bells[F.HIGH].seconds) failures.push("bass bells should ring longer than treble");
const castAllMs = Object.values(bells).reduce((sum, b) => sum + b.castMs, 0);

const hall = F.placeHall(RATE);
const hallStats = hall.map(stats);
if (hallStats.length !== 2 || hallStats.some(s => s.nan || s.clip || s.peak === 0)) failures.push("hall impulse invalid");

const report = { ok: failures.length === 0, failures, bells, hall: hallStats, castAllMs };
console.log(JSON.stringify(report, null, 2));
process.exitCode = report.ok ? 0 : 1;
