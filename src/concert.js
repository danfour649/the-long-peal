/* ================= The bells ================= */
/* The foundry script tag is text/plain, so the browser never executes it
   directly — and a stray script end-tag inside it could never break the
   page. Load it explicitly here for this thread; the casting worker below
   gets the same source as text. */
const foundrySrc = document.getElementById("foundry").textContent;
{ const el = document.createElement("script"); el.textContent = foundrySrc; document.head.appendChild(el); }
const RATE = HandbellFoundry.RATE;
const bellsEl = document.getElementById("bells"), bellEls = {};
/* Each pictured instrument plays a group of pitches. These buttons are the
   same thirty-seven bells one by one, for screen readers and the keyboard: a single tab
   stop, with the arrow keys moving along the row, which shows itself while in use. */
for (let m = HandbellFoundry.LOW; m <= HandbellFoundry.HIGH; m++) {
  const name = Arranger.name(m);
  const b = document.createElement("button");
  b.type = "button"; b.className = "bell"; b.textContent = name;
  b.tabIndex = m === HandbellFoundry.LOW ? 0 : -1;
  b.setAttribute("aria-label", "Ring the " + name + " handbell");
  b.addEventListener("click", () => tapBell(m));
  bellsEl.appendChild(b); bellEls[name] = b;
}
bellsEl.addEventListener("keydown", e => {
  const all = [...bellsEl.children], at = all.indexOf(e.target);
  const to = { ArrowRight: at + 1, ArrowUp: at + 1, ArrowLeft: at - 1, ArrowDown: at - 1, Home: 0, End: all.length - 1 }[e.key];
  if (to === undefined) return;
  e.preventDefault();
  const next = all[Math.max(0, Math.min(all.length - 1, to))];
  all[at].tabIndex = -1;
  next.tabIndex = 0;
  next.focus();
});
function tapBell(m) {
  ensureCtx();
  whenCast(() => { tap(Arranger.name(m)); Choir.say(m); });
}
Choir.mount(document.getElementById("scene"), tapBell);

const flashTimers = new Map();
function flash(name, vel) {
  const el = bellEls[name];
  clearTimeout(flashTimers.get(name));
  el.classList.add("rung");
  Choir.ring(Arranger.midi(name), vel);
  flashTimers.set(name, setTimeout(() => {
    el.classList.remove("rung");
    flashTimers.delete(name);
  }, 900));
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

const LEVEL = 0.9;
function ensureCtx() {
  if (ctx) { if (ctx.state !== "running") ctx.resume(); return; }
  if (navigator.audioSession) try { navigator.audioSession.type = "playback"; } catch { /* not supported */ }
  // A deep buffer: a busy phone would rather answer a tap a moment late than crackle.
  ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: "playback" });
  master = node("Gain", { gain: LEVEL });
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
  flash(name, 0.82);
}

/* ================= The concert ================= */
let playing = false, paused = false, frame = 0, songIdx = -1, concert = false;
let score, trim, booked, flashPos, liftPos, lyricPos, bookCue, endCue, audioOrigin, frozen, pendingStart;
// Strikes are handed to the audio clock this many seconds ahead. Long enough to ride
// out a sleeping tab, short enough that a phone never holds a whole carol of nodes.
let horizon = 10;
const scores = [], scoreOf = i => scores[i] ??= Arranger.perform(SONGS[i]);
const $ = id => document.getElementById(id);
const cardsEl = $("cards");
const glide = () => matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
SONGS.forEach((s, i) => {
  const c = document.createElement("div"); c.className = "card"; c.id = "card" + i;
  c.innerHTML = `<button class="chip" type="button"><span>${String(i + 1).padStart(2, "0")}</span>${s.title} <small></small></button>`;
  c.querySelector("button").addEventListener("click", () => {
    startSong(i, false);
    // Picked from further down the page: bring the bells back into view.
    const box = $("scene").getBoundingClientRect();
    if (box.top < -box.height / 3) $("scene").scrollIntoView({ block: "center", behavior: glide() });
  });
  cardsEl.appendChild(c);
  setTimeout(() => {
    const secs = Math.round(scoreOf(i).dur);
    c.querySelector("small").textContent = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}`;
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
  const card = $("card" + i);
  card.classList.add("playing");
  card.firstElementChild.setAttribute("aria-current", "true");
  cardsEl.scrollTo({ left: card.offsetLeft - (cardsEl.clientWidth - card.offsetWidth) / 2, behavior: glide() });
  $("songtitle").innerHTML = `${s.title}<span class="wide"> — ${s.year}</span>`;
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
  flashPos = liftPos = booked;
  book();
  endCue = cue(audioOrigin + score.dur + 2.2, finishSong);
  tick();
  keepAwake();
}

// Stop where we are, ready for playFrom(frozen).
function hold() {
  frozen = songTime();
  paused = true;
  silence();
  $("pause").textContent = "Resume";
  keepAwake();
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

// The picture and the words follow what is being heard, which on a phone or a wireless
// speaker can trail the audio clock by a good fraction of a second.
const LEAD = 0.11;
function tick() {
  const { notes, lyrics } = score, heard = songTime() - (ctx.outputLatency || 0);
  while (lyricPos < lyrics.length && lyrics[lyricPos].at <= heard) {
    $("lyric").textContent = lyrics[lyricPos++].lyric || "♪";
  }
  while (liftPos < notes.length && notes[liftPos].at <= heard + LEAD) {
    const ev = notes[liftPos++];
    if (ev.at > heard) Choir.lift(ev.midi, ev.at - heard);
  }
  while (flashPos < notes.length && notes[flashPos].at <= heard) {
    const ev = notes[flashPos++];
    if (heard - ev.at < 0.15) flash(ev.note, ev.vel);
  }
  $("bar").style.transform = `scaleX(${Math.max(0, Math.min(1, heard / score.dur))})`;
  frame = requestAnimationFrame(tick);
}

function finishSong() {
  if (concert && songIdx < SONGS.length - 1) return startSong(songIdx + 1, true, true);
  stop(true);
  $("bar").style.transform = "scaleX(1)";
  $("nowline").textContent = concert ? "That's the concert — Merry Christmas! Tap any carol to hear it again." : "Finished. Pick another carol, or play the whole concert.";
  $("lyric").textContent = "— Merry Christmas —";
}

function stop(ringOut = false) {
  playing = paused = false;
  pendingStart = null;
  silence(ringOut);
  $("concert").hidden = false;
  $("pause").hidden = $("stop").hidden = true;
  $("bar").style.transform = "scaleX(0)";
  const card = document.querySelector(".card.playing");
  card?.classList.remove("playing");
  card?.firstElementChild.removeAttribute("aria-current");
  keepAwake();
}

const idle = { title: $("songtitle").textContent, lyric: $("lyric").textContent };
$("concert").addEventListener("click", () => startSong(0, true));
$("stop").addEventListener("click", () => {
  stop();
  $("nowline").textContent = "Stopped. The bells are waiting.";
  $("lyric").textContent = idle.lyric;
  $("songtitle").textContent = idle.title;
});
$("pause").addEventListener("click", () => {
  if (!playing) return;
  carryOn = false;
  if (paused) {
    ensureCtx();
    playFrom(frozen);
  } else hold();
});

$("nowline").textContent = "Tuning the bells…";
whenCast(() => {
  if (!pendingStart && $("nowline").textContent === "Tuning the bells…") $("nowline").textContent = "The bells are tuned and waiting.";
});

/* ================= Coming and going ================= */
/* A phone starves the audio of a page it has put in the background, and the bells
   crackle as they die away. So on phones and tablets the choir fades, stops where it is
   and lets the audio sleep, then carries on from the same beat when the page returns.
   A computer has power to spare, and there the concert plays on behind other tabs. */
const handheld = matchMedia("(hover: none) and (pointer: coarse)");
let away = false, carryOn = false;

function leave() {
  if (!ctx || away || !handheld.matches) return;
  away = true;
  const ringing = playing && !paused;
  carryOn ||= ringing;
  if (ringing) hold();
  else silence();
  const now = ctx.currentTime;
  master.gain.cancelScheduledValues(now);
  master.gain.setTargetAtTime(0, now, 0.015);
  // Timed by the audio clock, because a hidden page's timers run late.
  cue(now + 0.1, () => { if (away) ctx.suspend(); });
}

async function comeBack() {
  if (!away) return;
  away = false;
  const now = ctx.currentTime;
  master.gain.cancelScheduledValues(now);
  master.gain.setTargetAtTime(LEVEL, now, 0.02);
  // Some phones wake the audio only at the next touch. Until then the button honestly
  // says Resume, and whichever comes first, the touch or the audio, starts the choir.
  if (ctx.state !== "running") try { await ctx.resume(); } catch { return; }
  if (carryOn && !away && playing && paused) playFrom(frozen);
  if (!away) carryOn = false;
}
document.addEventListener("visibilitychange", () => document.hidden ? leave() : comeBack());
window.addEventListener("pagehide", leave);
window.addEventListener("pageshow", comeBack);

/* Eleven minutes is longer than a phone waits before it dims and locks, which would now
   stop the concert. Ask it to stay awake for as long as the bells are ringing. */
let lamp = null, asking = false;
async function keepAwake() {
  const wanted = () => playing && !paused && !document.hidden;
  if (!wanted()) { lamp?.release(); lamp = null; return; }
  if (asking || lamp && !lamp.released || !navigator.wakeLock) return;
  asking = true;
  try { lamp = await navigator.wakeLock.request("screen"); } catch { /* low battery, or not allowed */ }
  asking = false;
  if (!wanted()) { lamp?.release(); lamp = null; }
}
document.addEventListener("visibilitychange", keepAwake);
