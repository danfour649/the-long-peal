/* ================= The arranger =================
   Turns a carol from src/carols.js into strikes for the choir. No audio, no page:
   check/score_check.mjs runs this same file in Node.

   1. read     tune and harmony into beats, refusing any bar that does not add up
   2. voice    each chord for bass and two inner bells, choosing the smoothest path
               through the whole carol (no parallel fifths, no missing thirds)
   3. ring     each strain in its manner:
                 toll     tune over a slow open fifth
                 duet     tune with one inner bell beneath it
                 chorale  four parts moving together, like a hymn
                 flow     bass bell, then the chord broken into a running figure
                 waltz    bass on one, chord on two and three
                 march    bass and chord alternating
                 peal     tune left to ring over a held chord, as in rounds
                 tutti    chorale, tune doubled at the octave, echoes on long notes
   4. damp     each bell when the harmony or a neighbouring note would smear it
   5. time     beats to seconds, with a breath between lines, fermatas and a
               broadening at the end */
const Arranger = (() => {
  const NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
  const LETTER = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const TONES = { "": [0, 4, 7], m: [0, 3, 7], "7": [0, 4, 7, 10], m7: [0, 3, 7, 10] };
  const LOW = 48, HIGH = 84, TINY = 1e-6;

  const pitchClass = s => (LETTER[s[0]] + (s[1] === "#" ? 1 : s[1] === "b" ? 11 : 0)) % 12;
  const midi = s => {
    const m = /^([A-G][#b]?)(\d)$/.exec(s);
    if (!m) throw new Error("not a note: " + s);
    return (+m[2] + 1) * 12 + LETTER[m[1][0]] + (m[1][1] === "#" ? 1 : m[1][1] === "b" ? -1 : 0);
  };
  const name = m => NAMES[m % 12] + (Math.floor(m / 12) - 1);
  const wobble = (i, k) => { const s = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return s - Math.floor(s); };

  function chord(sym) {
    const m = /^([A-G][#b]?)(m7|m|7)?(?:\/([A-G][#b]?))?$/.exec(sym);
    if (!m) throw new Error("not a chord: " + sym);
    const root = pitchClass(m[1]), pcs = TONES[m[2] || ""].map(t => (root + t) % 12);
    const bass = m[3] ? pitchClass(m[3]) : root;
    return { sym, root, third: pcs[1], fifth: pcs[2], seventh: pcs[3], bass, pcs: pcs.includes(bass) ? pcs : [...pcs, bass] };
  }

  /* ---------- 1. read ---------- */
  function read(text, start, meter, make) {
    const out = [];
    let at = start;
    for (const word of text.trim().split(/\s+/)) {
      if (word === "|") {
        const over = at / meter - Math.round(at / meter);
        if (Math.abs(over) > TINY) throw new Error(`bar line at beat ${at} in "${text}"`);
        continue;
      }
      const m = /^([^:^]+)(?::([\d.]+))?(\^)?$/.exec(word);
      if (!m) throw new Error("cannot read " + word);
      const len = m[2] ? +m[2] : 1;
      if (m[1] !== "r") out.push({ at, len, end: at + len, hold: !!m[3], ...make(m[1]) });
      at += len;
    }
    return { out, end: at };
  }

  function readSong(song) {
    const lines = [], tune = [], chords = [], bends = [];
    const start = song.pickup ? song.meter - song.pickup : 0;
    let at = start;
    song.order.forEach(([key, words, manner, loud], index) => {
      const strain = song.strains[key];
      const t = read(strain.tune, at, song.meter, s => ({ midi: midi(s), line: index }));
      const h = read(strain.harmony, at, song.meter, s => ({ ...chord(s), line: index }));
      if (Math.abs(t.end - h.end) > TINY) throw new Error(`${song.title}, strain ${key}: tune ${t.end - at} beats, harmony ${h.end - at}`);
      lines.push({ at, end: t.end, words, manner, loud, key });
      tune.push(...t.out);
      chords.push(...h.out);
      for (const n of t.out) if (n.hold) bends.push({ from: n.at, to: n.end, a: 0.7, b: 0.7 });
      at = t.end;
    });
    return { start, end: at, lines, tune, chords, bends };
  }

  /* ---------- 2. voice ---------- */
  function voice(score) {
    const { chords, tune } = score;
    const choices = chords.map(c => {
      const over = tune.filter(n => n.at < c.end - TINY && n.end > c.at + TINY);
      const top = over.length ? over[0].midi : 76, tail = over.length ? over.at(-1).midi : 76;
      // A quick dip in the tune does not push the whole chord down.
      const roof = Math.min(76, ...over.filter(n => n.at < c.at + TINY || n.len >= 1).map(n => n.midi));
      const list = [];
      for (let b = LOW; b <= 62; b++) {
        if (b % 12 !== c.bass || b >= roof - 5) continue;
        for (let t = b + 3; t < roof; t++) {
          if (!c.pcs.includes(t % 12)) continue;
          // Under a very low tune note there may be room for one inner bell only.
          if (roof - b < 12) list.push({ b, t, a: t, top, tail, cost: solo(c, b, t, t, top) + 6 });
          for (let a = t + 2; a < roof; a++) {
            if (!c.pcs.includes(a % 12)) continue;
            list.push({ b, t, a, top, tail, cost: solo(c, b, t, a, top) });
          }
        }
      }
      if (!list.length) throw new Error("no room to voice " + c.sym + " at beat " + c.at);
      return list.sort((x, y) => x.cost - y.cost).slice(0, 28);
    });
    let paths = choices[0].map(v => ({ v, total: v.cost, back: null }));
    for (let i = 1; i < choices.length; i++) {
      paths = choices[i].map(v => {
        let best = null;
        for (const p of paths) {
          const total = p.total + v.cost + move(p.v, v);
          if (!best || total < best.total) best = { v, total, back: p };
        }
        return best;
      });
    }
    let p = paths.reduce((x, y) => y.total < x.total ? y : x);
    for (let i = chords.length - 1; i >= 0; i--, p = p.back) Object.assign(chords[i], { b: p.v.b, t: p.v.t, a: p.v.a, top: p.v.top, tail: p.v.tail });
  }

  // How good one spacing of a chord is, on its own.
  function solo(c, b, t, a, top) {
    const sound = [b, t, a, top].map(m => m % 12), count = pc => sound.filter(x => x === pc).length;
    let cost = 0;
    if (!count(c.third)) cost += 30;
    if (count(c.third) > 1) cost += 5 * (count(c.third) - 1);
    if (!count(c.root)) cost += 14;
    if (!count(c.fifth)) cost += 2.5;
    if (c.seventh !== undefined) cost += count(c.seventh) ? 9 * (count(c.seventh) - 1) : 12;
    if (t - b < 7 && b < 55) cost += 4 + (7 - t + b);          // thirds low down turn to mud
    if (t - b > 19) cost += 3;
    if (a - t < 3 && a > t) cost += 3;
    if (a - t > 12) cost += 4;
    if (top - a > 12) cost += (top - a - 12) * 0.8;
    if (top - a < 3) cost += 2.5;
    // Never sound the note a suspended tune note is about to fall to.
    for (const m of [b, t, a]) { const rub = (top - m) % 12; if (rub === 1 || rub === 11) cost += m > top - 3 ? 40 : 10; }
    if (t < 53) cost += (53 - t) * 0.6;
    if (b > 57) cost += (b - 57) * 0.7;
    return cost;
  }

  // How well one spacing follows another.
  function move(p, v) {
    const from = [p.b, p.t, p.a, p.tail], to = [v.b, v.t, v.a, v.top];
    let cost = (Math.abs(v.t - p.t) + Math.abs(v.a - p.a)) * 0.7 + Math.abs(v.b - p.b) * 0.22;
    if (Math.abs(v.b - p.b) > 9) cost += 3;
    if (v.t > p.a || v.a < p.t) cost += 3;
    for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) {
      const gap = (from[j] - from[i]) % 12;
      if ((gap === 0 || gap === 7) && gap === (to[j] - to[i]) % 12 && from[i] !== to[i] && from[j] !== to[j]) cost += i === 0 && j === 3 ? 16 : 9;
    }
    return cost;
  }

  /* ---------- 3. ring ---------- */
  function ringLine(line, score, song, strike) {
    const tune = score.tune.filter(n => n.line === line.index);
    const chords = score.chords.filter(c => c.line === line.index);
    const { manner, loud } = line, { meter } = song, len = line.end - line.at;
    const chordAt = b => chords.find(c => b >= c.at - TINY && b < c.end - TINY);
    // Lines swell a little toward two thirds of the way and relax at the end.
    const arc = b => { const x = (b - line.at) / len; return 0.93 + 0.11 * Math.sin(Math.PI * Math.min(1, Math.pow(x, 1.25))); };
    const pulse = b => { const x = ((b % meter) + meter) % meter; return x < TINY ? 1.05 : Math.abs(x - meter / 2) < TINY ? 1.0 : Math.abs(x - Math.round(x)) < TINY ? 0.96 : 0.9; };
    // Everything under the tune gives way to it.
    const under = (at, m, vel, end, part) => strike({ at, midi: m, vel: vel * 0.76 * loud * arc(at), end, part });

    for (const n of tune) {
      const height = 1 + (n.midi - 74) * 0.004;
      strike({ at: n.at, midi: n.midi, vel: 0.9 * loud * arc(n.at) * pulse(n.at) * height, end: n.end, part: "tune", let: manner === "peal" });
      if (manner === "tutti" && n.len >= 0.5) under(n.at, n.midi - 12, 0.40, n.end, "double");
    }

    chords.forEach((c, i) => {
      const block = (at, end, bass, inner) => {
        if (bass) under(at, c.b, bass, end, "bass");
        if (inner) { under(at, c.t, inner, end, "inner"); under(at, c.a, inner, end, "inner"); }
      };
      if (manner === "toll") {
        if (i === 0 || c.bass !== chords[i - 1].bass) if (Math.abs(c.at % 2) < TINY || c.len >= 2) block(c.at, c.end, 0.5, 0);
        if (c.len >= 2) under(c.at, c.t, 0.32, c.end, "inner");
      } else if (manner === "duet") {
        under(c.at, c.a, 0.42, c.end, "inner");
        if (c.len >= meter / 2) under(c.at, c.t, 0.34, c.end, "inner");
      } else if (manner === "peal") {
        block(c.at, c.end, 0.42, 0.3);
      } else if (manner === "chorale" || manner === "tutti") {
        const big = manner === "tutti", every = meter === 6 ? 3 : meter === 3 ? 3 : 2;
        for (let b = c.at; b < c.end - TINY; b += every) block(b, c.end, (b === c.at ? 0.62 : 0.4) * (big ? 1.08 : 1), (b === c.at ? 0.42 : 0.32) * (big ? 1.08 : 1));
      }
    });

    if (manner === "flow") {
      const step = meter === 6 ? 1 : 0.5, figure = meter === 6 ? ["b", "t", "a", "up", "a", "t"] : ["b", "t", "a", "up", "a", "t", "a", "up"];
      for (const c of chords) {
        const up = [c.root, c.fifth, c.third].map(pc => c.a + 1 + ((pc - c.a - 1) % 12 + 12) % 12).filter(m => m > c.a + 2 && m <= 74).sort((x, y) => x - y)[0] ?? c.t;
        const bells = { ...c, up }, start = meter === 6 ? Math.round(((c.at % meter) + meter) % meter) : 0;
        for (let k = 0, b = c.at; b < c.end - TINY; k++, b += step) {
          const slot = k === 0 ? "b" : figure[(meter === 6 ? k + start : k) % figure.length];
          under(b, bells[slot === "b" && k ? "t" : slot], slot === "b" ? 0.56 : 0.36 - 0.03 * (k % 2), c.end, slot === "b" ? "bass" : "inner");
        }
      }
    }
    if (manner === "waltz" || manner === "march") {
      for (let b = Math.ceil(line.at - TINY); b < line.end - TINY; b++) {
        const c = chordAt(b);
        if (!c) continue;
        const beat = ((b % meter) + meter) % meter, fresh = Math.abs(c.at - b) < TINY;
        const down = manner === "waltz" ? beat === 0 : beat % 2 === 0;
        if (down || fresh) {
          // In a march the bass steps between the chord's root and fifth.
          const low = c.bass === c.root && c.fifth !== undefined ? [c.b - 5, c.b + 7].find(m => m >= LOW && m <= 60 && m < c.t) : undefined;
          const swap = manner === "march" && !fresh && beat % 4 === 2 && low !== undefined;
          under(b, swap ? low : c.b, beat === 0 ? 0.6 : 0.5, Math.min(c.end, b + (manner === "march" ? 1.9 : meter)), "bass");
        }
        if (!down) {
          under(b, c.t, 0.34, b + 0.8, "inner");
          under(b, c.a, 0.36, b + 0.8, "inner");
        }
      }
    }
    // While the full choir holds a long note, high bells answer with the chord.
    if (manner === "tutti") {
      for (const n of tune) {
        if (n.len < 2 - TINY && !(meter === 2 && n.len >= 1.5)) continue;
        const step = meter === 6 ? 1 : 0.5;
        for (let k = 0, b = n.at + (meter === 2 ? 0.5 : 1); b < n.end - TINY; k++, b += step) {
          const c = chordAt(b);
          let pool = [];
          for (let m = Math.max(n.midi - 9, 70); m <= HIGH; m++) if (c.pcs.includes(m % 12) && m !== n.midi) pool.push(m);
          if (pool.length > 4) pool = pool.slice(-4);
          if (pool.length) under(b, pool[k % pool.length], 0.3, n.end, "echo");
        }
      }
    }
  }

  /* ---------- 4 and 5. damp, then time ---------- */
  function perform(song) {
    const score = readSong(song);
    voice(score);
    const strikes = [];
    score.lines.forEach((line, index) => ringLine({ ...line, index }, score, song, s => strikes.push({ ...s, line: index })));

    // The last chord is rolled upward and left to ring.
    const last = score.chords.at(-1), lastTune = score.tune.at(-1);
    for (const s of strikes) if (s.at >= last.at - TINY && s.at < last.at + TINY) s.final = true;
    for (let m = lastTune.midi + 3, k = 0; m <= HIGH && k < 2; m++) {
      if (last.pcs.includes(m % 12)) strikes.push({ at: last.at, midi: m, vel: 0.36 * score.lines.at(-1).loud, end: last.end, part: "echo", line: last.line, final: true, k: ++k });
    }

    // One bell, one ringer: at any instant the tune wins, then the louder strike.
    const rank = { tune: 0, bass: 1, double: 2, inner: 3, echo: 4 };
    strikes.sort((x, y) => x.at - y.at || rank[x.part] - rank[y.part] || y.vel - x.vel);
    const kept = [];
    const recent = new Map();
    for (const s of strikes) {
      const was = recent.get(s.midi);
      if (was && s.at - was.at < 0.05) { was.end = Math.max(was.end, s.end); continue; }
      if (was && s.part !== "tune" && was.part === "tune" && s.at < was.end - TINY) continue;
      kept.push(s);
      recent.set(s.midi, s);
    }

    // A bell rings past its written length until something would clash with it: a
    // neighbouring tune note a step away, or a chord it does not belong to.
    const tune = kept.filter(s => s.part === "tune");
    for (const s of kept) {
      if (s.final) { s.stop = Infinity; continue; }
      if (s.let) { s.stop = s.end + 4; continue; }
      let stop = s.end;
      if (s.part === "tune") {
        const change = score.chords.find(c => c.at >= s.end - TINY && !c.pcs.includes(s.midi % 12));
        const step = tune.find(n => n.at >= s.end - TINY && Math.abs(n.midi - s.midi) <= 2);
        stop = Math.max(s.end, Math.min(change?.at ?? score.end, step?.at ?? score.end, s.end + song.meter));
      }
      s.stop = stop;
    }

    // Breathing: a little room after each line that has words, and a broadening
    // into the last chord.
    const bends = [...score.bends], per = 60 / song.tempo;
    score.lines.forEach((line, i) => {
      if (i === score.lines.length - 1 || line.manner === "peal") return;
      const pause = line.words ? 0.16 / per : 0;
      if (pause) bends.push({ from: line.end - 0.5, to: line.end, a: 0, b: 4 * pause });
    });
    bends.push({ from: Math.max(score.start, last.at - song.meter * (song.meter === 2 ? 2 : 1.25)), to: last.at, a: 0, b: 0.6 });
    const seconds = beat => {
      let t = beat - score.start;
      for (const { from, to, a, b } of bends) {
        const x = Math.min(beat, to) - from;
        if (x > 0) t += a * x + (b - a) * x * x / (2 * (to - from));
      }
      return t * per;
    };

    const order = { bass: 0, double: 1, inner: 2, tune: 3, echo: 4 };
    const notes = kept.map((s, i) => {
      const roll = s.final ? (order[s.part] + (s.k || 0)) * 0.05 + (s.part === "inner" ? (s.midi - last.t ? 0.03 : 0) : 0) : 0;
      const human = s.part === "tune" ? (wobble(i, 1) - 0.5) * 0.008 : (wobble(i, 1) - 0.35) * 0.014;
      const at = Math.max(0, seconds(s.at) + roll + (s.final ? 0 : human));
      const smear = s.part === "tune" ? 0.05 : 0.03;
      return {
        at, midi: s.midi, note: name(s.midi), part: s.part, line: s.line, beat: s.at,
        vel: Math.min(1, s.vel * (0.97 + 0.06 * wobble(i, 2))),
        written: seconds(s.end) - seconds(s.at),
        damp: s.stop === Infinity ? 0 : Math.max(0.08, seconds(Math.min(s.stop, score.end)) + smear - at)
      };
    }).sort((x, y) => x.at - y.at);

    // Whichever comes first: the ringer's hand, or the bell being struck again.
    const ringing = new Map();
    for (const n of notes) {
      const was = ringing.get(n.midi);
      if (was) was.damp = Math.min(was.damp || Infinity, n.at - was.at);
      ringing.set(n.midi, n);
    }
    return {
      notes, score,
      lyrics: score.lines.map(l => ({ at: seconds(l.at), lyric: l.words })),
      dur: seconds(score.end)
    };
  }

  return { midi, name, chord, readSong, perform };
})();
