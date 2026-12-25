/* ================= The bells ================= */
/* The foundry script tag is text/plain, so the browser never executes it
   directly — and a stray script end-tag inside it could never break the
   page. Load it explicitly here for this thread; the casting worker below
   gets the same source as text. */
const foundrySrc = document.getElementById("foundry").textContent;
{ const el = document.createElement("script"); el.textContent = foundrySrc; document.head.appendChild(el); }
const RATE = HandbellFoundry.RATE;
const bellsEl = document.getElementById("bells"), bellEls = {};
Choir.mount(document.getElementById("scene"));
for (let m = HandbellFoundry.LOW; m <= HandbellFoundry.HIGH; m++) {
  const name = Arranger.name(m);
  const b = document.createElement("button");
  b.type = "button"; b.className = "bell"; b.title = "Ring the " + name + " handbell";
  b.setAttribute("aria-label", "Ring the " + name + " handbell");
  b.textContent = name;
  b.addEventListener("click", () => { ensureCtx(); whenCast(() => tap(name)); });
  bellsEl.appendChild(b); bellEls[name] = b;
}
window.ringTappedBell = name => { ensureCtx(); whenCast(() => tap(name)); };
const flashTimers = new Map();
function flash(...names) {
  const els = names.map(name => bellEls[name]);
  for (const el of els) el.classList.remove("rung");
  void bellsEl.offsetWidth;                                // restart the swing, one reflow for all
  names.forEach((name, i) => {
    clearTimeout(flashTimers.get(name));
    els[i].classList.add("rung");
    Choir.ring(name);
    flashTimers.set(name, setTimeout(() => {
      els[i].classList.remove("rung");
      flashTimers.delete(name);
    }, 900));
  });
}

let ctx = null, master = null, dry = null, hall = null, strips = {}, cast = {}, hallIR = null, ready = false, wanting = [];
const voices = new Set(), taps = new Map();

function takeCast(d) {
  if (d.hall) hallIR = d.hall;
  else cast[d.midi] = d.buf;
  if (!ready && hallIR && Object.keys(cast).length === HandbellFoundry.HIGH - HandbellFoundry.LOW + 1) {
    ready = true;
    wanting.splice(0).forEach(f => f());
  }
}
function castHere() {
  const jobs = [];
  for (let m = HandbellFoundry.HIGH; m >= HandbellFoundry.LOW; m--) jobs.push(() => takeCast({ midi: m, buf: HandbellFoundry.castHandbell(m, RATE) }));
  jobs.push(() => takeCast({ hall: HandbellFoundry.placeHall(RATE) }));
  const next = () => { jobs.shift()?.(); if (jobs.length) setTimeout(next, 8); };
  next();
}
try {
  const job = `;for (let m = ${HandbellFoundry.HIGH}; m >= ${HandbellFoundry.LOW}; m--) { const buf = HandbellFoundry.castHandbell(m, ${RATE}); postMessage({ midi: m, buf }, [buf.buffer]); } const hall = HandbellFoundry.placeHall(${RATE}); postMessage({ hall }, hall.map(h => h.buffer));`;
  const url = URL.createObjectURL(new Blob([foundrySrc + job], { type: "text/javascript" }));
  let worker;
  try { worker = new Worker(url); }
  finally { URL.revokeObjectURL(url); }
  worker.onmessage = e => { takeCast(e.data); if (ready) worker.terminate(); };
  worker.onerror = e => { e.preventDefault(); if (!ready) { worker.terminate(); castHere(); } };
} catch { castHere(); }
const whenCast = f => ready ? f() : wanting.push(f);

function node(kind, set = {}) {
  const n = ctx["create" + kind]();
  for (const k in set) n[k] instanceof AudioParam ? n[k].value = set[k] : n[k] = set[k];
  return n;
}
function chain(...n) { n.reduce((a, b) => (a.connect(b), b)); return n[0]; }
function makeBuffer(channels, rate = RATE) {
  const b = ctx.createBuffer(channels.length, channels[0].length, rate);
  channels.forEach((c, k) => b.copyToChannel(c, k));
  return b;
}
function resampleHall(channels, to) {
  if (to === RATE) return makeBuffer(channels);
  return makeBuffer(channels.map(h => {
    const n = Math.floor(h.length * to / RATE), o = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const p = i * RATE / to, j = Math.floor(p);
      o[i] = h[j] + ((h[j + 1] ?? 0) - h[j]) * (p - j);
    }
    let e = 0; for (let i = 0; i < n; i++) e += o[i] * o[i];
    const g = 1 / Math.sqrt(e || 1);
    for (let i = 0; i < n; i++) o[i] *= g;
    return o;
  }), to);
}

function ensureCtx() {
  if (ctx) { if (ctx.state !== "running") ctx.resume(); return; }
  if (navigator.audioSession) try { navigator.audioSession.type = "playback"; } catch { /* not supported */ }
  ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: "playback" });
  master = node("Gain", { gain: 0.9 });
  dry = node("Gain", { gain: 0.8 });
  const hp = node("BiquadFilter", { type: "highpass", frequency: 70, Q: 0.6 });
  const body = node("BiquadFilter", { type: "peaking", frequency: 300, Q: 0.7, gain: -1.5 });
  const air = node("BiquadFilter", { type: "highshelf", frequency: 6000, gain: 1.5 });
  // Touches only the biggest chords; the players' own dynamics do the rest.
  const comp = node("DynamicsCompressor", { threshold: -11, knee: 12, ratio: 2.5, attack: 0.010, release: 0.25 });
  hall = node("Convolver", { normalize: false });
  const wet = node("Gain", { gain: 0.34 });
  chain(dry, hp, body, air, comp, master, ctx.destination);
  chain(body, hall, wet, comp);
  // The choir stands in a horseshoe. Pitch sweeps across it and back, so bass, tune
  // and trebles are each spread around the centre instead of leaning to one side.
  for (let m = HandbellFoundry.LOW; m <= HandbellFoundry.HIGH; m++) {
    const sweep = Math.abs((m - HandbellFoundry.LOW) / 12 % 2 - 1) * -2 + 1, wide = m < 60 ? 0.28 : 0.55;
    strips[m] = node("StereoPanner", { pan: sweep * wide });
    strips[m].connect(dry);
  }
  whenCast(() => {
    hall.buffer = resampleHall(hallIR, ctx.sampleRate);
    for (const m of Object.keys(cast)) {
      const buf = ctx.createBuffer(1, cast[m].length, RATE);
      buf.copyToChannel(cast[m], 0);
      cast[m] = buf;
    }
  });
}

// A gloved hand: quick, not instant, and slower on the big bells.
function damp(voice, when, hand = 0.032 + 0.036 * (HandbellFoundry.HIGH - voice.midi) / 36) {
  const { source, gain, start } = voice;
  if (start >= when) {
    source.stop(when);
    return;
  }
  gain.cancelScheduledValues(when);
  gain.setTargetAtTime(0, when, hand);
  source.stop(when + hand * 8);
}

function ring(name, start, vel, offset = 0, trim = 1) {
  const m = Arranger.midi(name);
  const source = node("BufferSource", { buffer: cast[m] });
  // Struck harder, a bell is brighter as well as louder.
  const tone = node("BiquadFilter", { type: "highshelf", frequency: 440 * 2 ** ((m - 69) / 12) * 1.45, gain: 10 * (Math.min(1, vel) - 0.95) });
  const level = node("Gain", { gain: vel * trim });
  chain(source, tone, level, strips[m]);
  const voice = { source, gain: level.gain, start, midi: m };
  voices.add(voice);
  source.onended = () => {
    voices.delete(voice);
    if (taps.get(name) === voice) taps.delete(name);
    level.disconnect();
  };
  // Restore a ringing bell partway through its decay without a second attack.
  if (offset > 0) {
    level.gain.setValueAtTime(0, start);
    level.gain.linearRampToValueAtTime(vel * trim, start + 0.008);
  }
  source.start(start, offset);
  return voice;
}

function tap(name) {
  const when = ctx.currentTime + 0.012;
  if (taps.has(name)) damp(taps.get(name), when, 0.012);
  taps.set(name, ring(name, when, 0.82));
  flash(name);
}

/* ================= The concert ================= */
let playing = false, paused = false, frame = 0, songIdx = -1, concert = false;
let score, trim, booked, flashPos, lyricPos, bookCue, endCue, audioOrigin, frozen, pendingStart;
// Strikes are handed to the audio clock this many seconds ahead. Long enough to ride
// out a sleeping tab, short enough that a phone never holds a whole carol of nodes.
let horizon = 10;
const scores = [], scoreOf = i => scores[i] ??= Arranger.perform(SONGS[i]);
const $ = id => document.getElementById(id);
const cardsEl = $("cards");
SONGS.forEach((s, i) => {
  const c = document.createElement("div"); c.className = "card"; c.id = "card" + i;
  c.innerHTML = `<button class="chip" type="button">${i + 1}. ${s.title}</button><p class="meta" hidden>${s.by}<br>${s.year}<span></span></p><p class="pd" hidden>${s.pd}</p>`;
  c.querySelector("button").addEventListener("click", () => startSong(i, false));
  cardsEl.appendChild(c);
  setTimeout(() => {
    const secs = Math.round(scoreOf(i).dur);
    c.querySelector("span").textContent = ` · ${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}`;
  }, 30 * i);
});

function songTime() {
  return paused ? frozen : Math.max(frozen, ctx.currentTime - audioOrigin);
}

// A silent source whose end wakes the page: unlike a timer, it keeps the audio
// clock's time even when the tab is in the background.
function cue(when, then) {
  const c = node("ConstantSource", { offset: 0 });
  c.connect(ctx.destination);
  c.onended = () => { c.disconnect(); then(); };
  c.start();
  c.stop(when);
  return c;
}
function cancel(c) {
  if (!c) return;
  c.onended = null;
  c.stop();
  c.disconnect();
}

function silence(ringOut = false) {
  cancelAnimationFrame(frame);
  cancel(bookCue);
  cancel(endCue);
  bookCue = endCue = null;
  /* On a natural finish the last bells are left alone to ring out; their
     onended handlers remove them from these sets and disconnect them. */
  if (!ringOut) {
    for (const voice of voices) damp(voice, ctx.currentTime);
    voices.clear();
    taps.clear();
  }
  for (const [name, timer] of flashTimers) {
    clearTimeout(timer);
    bellEls[name].classList.remove("rung");
  }
  flashTimers.clear();
  Choir.hush();
}

function startSong(i, inConcert, ringOut = false) {
  ensureCtx();
  stop(ringOut);
  $("concert").hidden = true;
  $("stop").hidden = false;
  const begin = () => beginSong(i, inConcert);
  pendingStart = begin;
  whenCast(() => {
    if (pendingStart !== begin) return;
    pendingStart = null;
    begin();
  });
}

function beginSong(i, inConcert) {
  songIdx = i;
  concert = inConcert;
  const s = SONGS[i];
  score = scoreOf(i);
  trim = s.trim ?? 1;
  playing = true;
  $("card" + i).classList.add("playing");
  $("songtitle").textContent = s.title + " — " + s.year;
  $("nowline").textContent = "Now ringing: " + s.title + " (" + s.by + ")";
  $("pause").hidden = false;
  playFrom(0);
}

function playFrom(position) {
  frozen = position;
  paused = false;
  $("pause").textContent = "Pause";
  const start = ctx.currentTime + 0.12, { notes } = score;
  audioOrigin = start - position;
  lyricPos = booked = 0;
  // Resuming mid-phrase: put back just the bells that are still ringing.
  for (; booked < notes.length && notes[booked].at < position; booked++) {
    const ev = notes[booked], offset = position - ev.at;
    if (offset < cast[ev.midi].duration && !(ev.damp && offset >= ev.damp)) strike(ev, start, offset);
  }
  flashPos = booked;
  book();
  endCue = cue(audioOrigin + score.dur + 2.2, finishSong);
  tick();
}

function strike(ev, when, offset = 0) {
  const voice = ring(ev.note, when, ev.vel, offset, trim);
  if (ev.damp) damp(voice, audioOrigin + ev.at + ev.damp);
}

function book() {
  const { notes } = score, until = ctx.currentTime - audioOrigin + horizon;
  for (; booked < notes.length && notes[booked].at < until; booked++) strike(notes[booked], audioOrigin + notes[booked].at);
  bookCue = booked < notes.length ? cue(ctx.currentTime + horizon / 2, book) : null;
}

function tick() {
  const elapsed = songTime();
  while (lyricPos < score.lyrics.length && score.lyrics[lyricPos].at <= elapsed) {
    $("lyric").textContent = score.lyrics[lyricPos++].lyric || "♪";
  }
  const struck = [];
  while (flashPos < score.notes.length && score.notes[flashPos].at <= ctx.currentTime - audioOrigin) {
    const ev = score.notes[flashPos++];
    if (elapsed - ev.at < 0.15) struck.push(ev.note);
  }
  if (struck.length) flash(...struck);
  $("bar").style.width = Math.min(100, elapsed / score.dur * 100) + "%";
  frame = requestAnimationFrame(tick);
}

function finishSong() {
  if (concert && songIdx < SONGS.length - 1) return startSong(songIdx + 1, true, true);
  stop(true);
  $("bar").style.width = "100%";
  $("nowline").textContent = concert ? "That's the concert — Merry Christmas! Tap any carol to hear it again." : "Finished. Pick another carol, or play the whole concert.";
  $("lyric").textContent = "— Merry Christmas —";
}

function stop(ringOut = false) {
  playing = paused = false;
  pendingStart = null;
  silence(ringOut);
  $("concert").hidden = false;
  $("pause").hidden = $("stop").hidden = true;
  $("bar").style.width = "0%";
  document.querySelector(".card.playing")?.classList.remove("playing");
}

$("concert").addEventListener("click", () => startSong(0, true));
$("stop").addEventListener("click", () => {
  stop();
  $("nowline").textContent = "Stopped. The bells are waiting.";
  $("lyric").textContent = "—";
  $("songtitle").textContent = "The Choir of Thirty-Seven Bells";
});
$("pause").addEventListener("click", () => {
  if (!playing) return;
  if (paused) {
    ensureCtx();
    playFrom(frozen);
  } else {
    frozen = songTime();
    paused = true;
    silence();
    $("pause").textContent = "Resume";
  }
});

$("nowline").textContent = "Tuning the bells…";
whenCast(() => {
  if (!pendingStart && $("nowline").textContent === "Tuning the bells…") $("nowline").textContent = "The bells are tuned and waiting.";
});

/* Android Chrome starves a live AudioContext when the tab is backgrounded,
   which crackles as the bells die away. Fade, hush the booked voices, then
   suspend; on return, resume from the frozen concert position. */
let heldByPage = false, resumeAfterHold = false, fadeTimer = 0;
function pageHidden() {
  return document.hidden || document.visibilityState === "hidden";
}
function fadeMaster(to, seconds) {
  if (!ctx || !master) return;
  const t = ctx.currentTime, from = Math.max(0.0001, master.gain.value);
  master.gain.cancelScheduledValues(t);
  master.gain.setValueAtTime(from, t);
  master.gain.exponentialRampToValueAtTime(Math.max(0.0001, to), t + seconds);
}
function holdForBackground() {
  if (!ctx || heldByPage) return;
  heldByPage = true;
  resumeAfterHold = playing && !paused;
  if (resumeAfterHold) {
    frozen = songTime();
    paused = true;
    silence();
  } else {
    for (const voice of [...voices]) damp(voice, ctx.currentTime);
    voices.clear();
    taps.clear();
    Choir.hush();
  }
  fadeMaster(0, 0.05);
  clearTimeout(fadeTimer);
  fadeTimer = setTimeout(() => {
    if (pageHidden() && ctx && ctx.state === "running") ctx.suspend().catch(() => {});
  }, 70);
}
function releaseFromBackground() {
  if (!ctx || !heldByPage) return;
  heldByPage = false;
  clearTimeout(fadeTimer);
  const wake = () => {
    fadeMaster(0.9, 0.08);
    if (resumeAfterHold && playing) {
      resumeAfterHold = false;
      playFrom(frozen);
    } else resumeAfterHold = false;
  };
  if (ctx.state === "running") wake();
  else ctx.resume().then(wake).catch(() => {});
}
document.addEventListener("visibilitychange", () => { pageHidden() ? holdForBackground() : releaseFromBackground(); });
window.addEventListener("pagehide", holdForBackground);
window.addEventListener("pageshow", releaseFromBackground);
window.addEventListener("freeze", holdForBackground);
if (window.AudioContext || window.webkitAudioContext) {
  document.addEventListener("visibilitychange", () => {
    if (!pageHidden() && ctx && ctx.state !== "running" && !heldByPage) ctx.resume().catch(() => {});
  });
}
