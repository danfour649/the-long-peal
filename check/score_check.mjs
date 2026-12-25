/* Offline checks for the music itself: are these the real tunes, do the bars add up,
   does the harmony fit, and can thirty-seven bells play it cleanly? */
import fs from "fs";
import vm from "vm";
import { TUNES, readAbc } from "./tunes.mjs";

const src = f => fs.readFileSync(new URL("../src/" + f, import.meta.url), "utf8");
const ctx = { Math };
vm.createContext(ctx);
vm.runInContext(src("carols.js") + src("arranger.js") + "\nthis.SONGS = SONGS; this.Arranger = Arranger;", ctx);
const { SONGS, Arranger } = ctx;

const failures = [], report = {};
const near = (a, b) => Math.abs(a - b) < 1e-6;
if (SONGS.length !== 10) failures.push("expected 10 carols");

for (const song of SONGS) {
  const fail = s => failures.push(`${song.title}: ${s}`);
  let done;
  try { done = Arranger.perform(song); } catch (e) { fail(e.message); continue; }   // also counts every bar
  const { score, notes, lyrics, dur } = done;

  /* 1. The sung lines must be the published tune, then a repeat of all or the end of it. */
  const ref = readAbc(TUNES[song.title]);
  const sung = score.tune.filter(n => { const l = score.lines[n.line]; return l.words && l.manner !== "peal" && l.key !== "last"; });
  const shift = sung[0].midi - ref[0].midi;
  const same = (ours, theirs, where) => {
    for (let i = 0; i < theirs.length; i++) {
      if (!ours[i]) return fail(`${where} stops at note ${i + 1} of ${theirs.length}`);
      if (ours[i].midi - shift !== theirs[i].midi) return fail(`${where}, note ${i + 1}: wrong pitch ${Arranger.name(ours[i].midi)}`);
      if (i < theirs.length - 1 && !near(ours[i].len, theirs[i].len)) return fail(`${where}, note ${i + 1}: ${ours[i].len} beats, printed ${theirs[i].len}`);
    }
  };
  same(sung, ref, "verse 1");
  const again = sung.slice(ref.length);
  if (again.length > ref.length) fail("more music than two verses");
  if (again.length) same(again, ref.slice(ref.length - again.length), "repeat");

  /* 2. Tune notes that land with a chord belong to it, bar a few leaning notes. */
  const landing = score.chords.map(c => ({ c, n: score.tune.find(n => near(n.at, c.at)) })).filter(x => x.n);
  const leaning = landing.filter(({ c, n }) => !c.pcs.includes(n.midi % 12));
  if (leaning.length > landing.length * 0.15) fail(`${leaning.length} of ${landing.length} chords miss the tune: ` + leaning.map(x => `${x.c.sym}/${Arranger.name(x.n.midi)}@${x.c.at}`).join(" "));
  const bare = score.chords.filter(c => ![c.b, c.t, c.a, c.top].some(m => m % 12 === c.third));
  if (bare.length) fail(`${bare.length} chords have no third: ` + bare.map(c => c.sym + "@" + c.at).join(" "));

  /* 3. The outer parts never move in parallel fifths or octaves. */
  let parallels = 0;
  for (let i = 1; i < score.chords.length; i++) {
    const p = score.chords[i - 1], c = score.chords[i], gap = (c.top - c.b) % 12;
    if ((gap === 0 || gap === 7) && (p.tail - p.b) % 12 === gap && p.b !== c.b && p.tail !== c.top && Math.sign(c.b - p.b) === Math.sign(c.top - p.tail)) parallels++;
  }
  if (parallels > 2) fail(`${parallels} parallel fifths or octaves between tune and bass`);

  /* 4. What the choir is asked to do. */
  for (const n of notes) {
    if (n.midi < 48 || n.midi > 84) fail("no such bell: " + n.note);
    if (!(n.vel > 0.05 && n.vel <= 1) || !Number.isFinite(n.at) || !(n.damp >= 0)) fail("bad strike " + JSON.stringify(n));
  }
  const until = n => n.at + (n.damp || 4);
  let clashes = [], crowd = 0;
  for (let i = 0; i < notes.length; i++) {
    let sounding = 0;
    for (let j = 0; j < notes.length; j++) {
      const a = notes[j], b = notes[i];
      if (a.at <= b.at && until(a) > b.at + 0.02) sounding++;
      if (j < i && a.midi === b.midi && until(a) > b.at + 1e-6) fail(`${b.note} struck again at ${b.at.toFixed(2)} s while still booked`);
      if (j < i && a.part === "tune" && b.part !== "tune" && a.midi === b.midi && b.at < a.at + a.written - 0.02) fail(`${b.part} cuts off the tune on ${b.note} at ${b.at.toFixed(2)} s`);
      // A semitone rub longer than a passing note, outside the scale-long rounds.
      if (j < i && Math.abs(a.midi - b.midi) === 1 && score.lines[a.line].manner !== "peal" && Math.min(until(a), until(b)) - b.at > 0.3) clashes.push(`${a.note}/${b.note}@beat ${b.beat}`);
    }
    crowd = Math.max(crowd, sounding);
  }
  if (clashes.length > 4) fail(`${clashes.length} lasting semitone clashes: ${clashes.join(" ")}`);
  if (crowd > 16) fail(`${crowd} bells ringing at once`);
  if (lyrics.some((l, i) => i && l.at <= lyrics[i - 1].at)) fail("words out of order");
  if (lyrics.filter(l => l.lyric).length < 5) fail("words missing");

  report[song.title] = { seconds: +dur.toFixed(1), strikes: notes.length, tuneNotes: ref.length, chords: score.chords.length, leaning: leaning.length, parallels, clashes, mostBells: crowd };
}

console.log(JSON.stringify({ ok: !failures.length, failures, report }, null, 2));
process.exitCode = failures.length ? 1 : 0;
