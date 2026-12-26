"use strict";
/* ---------- The pocket player ----------
   The embed page's whole orchestra: the same foundry and arranger as the
   concert page, with a scheduler just big enough for one carol at a time.
   Pause is the audio clock itself — suspend() freezes every bell mid-ring. */
const $ = id => document.getElementById(id);
const RATE = HandbellFoundry.RATE;
const pick = $("pick"), playBtn = $("play"), lyricEl = $("lyric"), noteEl = $("note"), fillEl = $("fill");

SONGS.forEach((s, i) => {
  const o = document.createElement("option");
  o.value = i; o.textContent = s.title;
  pick.appendChild(o);
});

/* Cast the 37 bells in a worker, the way the concert page does, so the page
   never locks up while it works; fall back to casting here, a few at a time. */
const cast = {}; let hallIR = null, ready = false;
function takeCast(d) {
  if (d.hall) hallIR = d.hall; else cast[d.midi] = d.buf;
  if (!ready && hallIR && Object.keys(cast).length === HandbellFoundry.HIGH - HandbellFoundry.LOW + 1) {
    ready = true; playBtn.disabled = false; playBtn.textContent = "Play";
  }
}
function castHere() {
  const jobs = [];
  for (let m = HandbellFoundry.HIGH; m >= HandbellFoundry.LOW; m--)
    jobs.push(() => takeCast({ midi: m, buf: HandbellFoundry.castHandbell(m, RATE) }));
  jobs.push(() => takeCast({ hall: HandbellFoundry.placeHall(RATE) }));
  const next = () => { jobs.shift()?.(); if (jobs.length) setTimeout(next, 8); };
  next();
}
try {
  const job = `;for (let m = ${HandbellFoundry.HIGH}; m >= ${HandbellFoundry.LOW}; m--) { const buf = HandbellFoundry.castHandbell(m, ${RATE}); postMessage({ midi: m, buf }, [buf.buffer]); } const hall = HandbellFoundry.placeHall(${RATE}); postMessage({ hall }, hall.map(h => h.buffer));`;
  const url = URL.createObjectURL(new Blob([document.scripts[0].textContent + job], { type: "text/javascript" }));
  let worker;
  try { worker = new Worker(url); } finally { URL.revokeObjectURL(url); }
  worker.onmessage = e => { takeCast(e.data); if (ready) worker.terminate(); };
  worker.onerror = e => { e.preventDefault(); if (!ready) { worker.terminate(); castHere(); } };
} catch { castHere(); }

let ctx = null, master = null, buffers = {};
function ensureCtx() {
  if (ctx) return;
  ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: "playback" });
  master = ctx.createGain(); master.gain.value = 0.9;
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -11; comp.knee.value = 12; comp.ratio.value = 2.5; comp.attack.value = 0.01; comp.release.value = 0.25;
  master.connect(comp); comp.connect(ctx.destination);
  const wet = ctx.createGain(); wet.gain.value = 0.3;
  const hall = ctx.createConvolver(); hall.normalize = false;
  const hb = ctx.createBuffer(hallIR.length, hallIR[0].length, RATE);
  hallIR.forEach((c, k) => hb.copyToChannel(c, k));
  hall.buffer = hb;
  master.connect(hall); hall.connect(wet); wet.connect(comp);
  for (let m = HandbellFoundry.LOW; m <= HandbellFoundry.HIGH; m++) {
    const b = ctx.createBuffer(1, cast[m].length, RATE);
    b.copyToChannel(cast[m], 0);
    buffers[m] = b;
  }
}

function ring(ev, when) {
  const src = ctx.createBufferSource(); src.buffer = buffers[ev.midi];
  const g = ctx.createGain(); g.gain.value = Math.min(1, ev.vel) * 0.9;
  src.connect(g); g.connect(master);
  if (ev.damp) {
    const t = when + ev.damp;
    g.gain.setValueAtTime(Math.min(1, ev.vel) * 0.9, Math.max(when, t - 0.03));
    g.gain.linearRampToValueAtTime(0.0001, t + 0.05);
    src.stop(t + 0.15);
  }
  src.start(when);
}

let score = null, origin = 0, booked = 0, lyricPos = 0, playing = false, timer = null, frame = null;
const songTime = () => ctx.currentTime - origin;

function book() {
  const until = songTime() + 0.35;
  while (booked < score.notes.length && score.notes[booked].at < until)
    ring(score.notes[booked], origin + score.notes[booked].at), booked++;
}
function tick() {
  const heard = songTime();
  while (lyricPos < score.lyrics.length && score.lyrics[lyricPos].at <= heard) {
    const line = score.lyrics[lyricPos++].lyric;
    if (line) lyricEl.textContent = line;
  }
  const last = score.notes[Math.min(booked, score.notes.length - 1)];
  if (last) noteEl.textContent = "Now ringing: " + last.note;
  fillEl.style.transform = `scaleX(${Math.max(0, Math.min(1, heard / score.dur))})`;
  if (heard > score.dur + 2.4) return stop();
  frame = requestAnimationFrame(tick);
}
function start() {
  ensureCtx();
  if (ctx.state === "suspended") ctx.resume();
  score = Arranger.perform(SONGS[+pick.value]);
  origin = ctx.currentTime + 0.15; booked = 0; lyricPos = 0;
  lyricEl.textContent = "♪";
  playing = true; playBtn.textContent = "Pause";
  timer = setInterval(book, 110); book(); tick();
}
function stop() {
  playing = false;
  clearInterval(timer); cancelAnimationFrame(frame);
  if (ctx && ctx.state === "running") ctx.close(), ctx = null, buffers = {};
  playBtn.textContent = "Play";
  fillEl.style.transform = "scaleX(0)";
  noteEl.textContent = "";
  lyricEl.textContent = "Thirty-seven handbells, cast in your browser. No recordings — pick a carol and press play.";
}
playBtn.addEventListener("click", () => {
  if (!ready) return;
  if (!playing) return start();
  if (ctx.state === "running") { ctx.suspend(); playBtn.textContent = "Resume"; }
  else { ctx.resume(); playBtn.textContent = "Pause"; }
});
pick.addEventListener("change", () => { if (playing) stop(); });
