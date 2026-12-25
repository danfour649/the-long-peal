"use strict";
/* ================= The music =================
   Notes are [name, beats]. A phrase is one line of words, one chord, and its notes.
   Chords ring softly underneath at the start of each phrase, low bell first,
   the way a handbell choir pads under a melody. All tunes traditional / pre-1900. */
const SONGS = [
{ title:"God Rest Ye Merry, Gentlemen", year:"Traditional · printed 1833", tempo:104, by:"Traditional English carol",
  pd:"Traditional — no author to license.",
  phrases:[
   {lyric:"God rest ye merry, gentlemen, let nothing you dismay", chord:["E3","A3","C4","E4"], notes:[["E4",1],["A4",1],["A4",1],["C5",1],["B4",1],["A4",1],["G4",1],["F4",1],["E4",1],["D4",1],["E4",1],["A4",3]]},
   {lyric:"Remember Christ our Saviour was born on Christmas Day", chord:["E3","A3","C4","E4"], notes:[["E4",1],["A4",1],["A4",1],["C5",1],["B4",1],["A4",1],["G4",1],["F4",1],["E4",1],["D4",1],["E4",1],["A4",3]]},
   {lyric:"To save us all from Satan's power when we were gone astray", chord:["F3","A3","C4","F4"], notes:[["A4",1],["C5",1],["C5",1],["D5",1],["C5",1],["B4",1],["A4",1],["G4",1],["F4",1],["E4",1],["D4",1],["E4",3]]},
   {lyric:"O tidings of comfort and joy, comfort and joy", chord:["C3","G3","C4","E4"], notes:[["E4",1],["A4",1],["B4",1],["C5",1.5],["B4",.5],["A4",1],["G4",1],["F4",1],["E4",1],["D4",1],["E4",1],["A4",3]]},
   {lyric:"O tidings of comfort and joy", chord:["E3","A3","C4","E4"], notes:[["E4",1],["G4",1],["A4",1],["B4",1],["C5",2],["B4",1],["A4",3]]}
  ]},
{ title:"The First Noël", year:"Traditional · printed 1823", tempo:92, by:"Traditional English / French carol",
  pd:"Traditional — centuries old before it was ever printed.",
  phrases:[
   {lyric:"The first Noël the angel did say", chord:["C3","G3","C4","E4"], notes:[["E4",1],["G4",1],["A4",1],["G4",1],["E4",1],["F4",1],["G4",2],["G4",1]]},
   {lyric:"Was to certain poor shepherds in fields as they lay", chord:["F3","A3","C4","F4"], notes:[["A4",1],["G4",1],["A4",1],["C5",1],["B4",1],["A4",1],["G4",2],["E4",1]]},
   {lyric:"In fields where they lay keeping their sheep", chord:["C3","G3","C4","E4"], notes:[["E4",1],["G4",1],["A4",1],["G4",1],["E4",1],["F4",1],["G4",2],["G4",1]]},
   {lyric:"On a cold winter's night that was so deep", chord:["F3","A3","C4","F4"], notes:[["A4",1],["G4",1],["A4",1],["C5",1],["B4",1],["A4",1],["G4",3]]},
   {lyric:"Noël, Noël, Noël, Noël — born is the King of Israel", chord:["G3","B3","D4","G4"], notes:[["D5",1],["C5",1],["B4",1],["C5",1],["D5",2],["B4",1],["A4",1],["B4",1],["C5",1],["A4",1],["G4",1],["A4",1],["B4",1],["G4",3]]}
  ]},
{ title:"Deck the Halls", year:"Welsh tune, 16th century · words 1862", tempo:132, by:"Tune: Welsh traditional · Words: Thomas Oliphant",
  pd:"A 16th-century Welsh tune; the English words are from 1862.",
  phrases:[
   {lyric:"Deck the halls with boughs of holly — fa la la la la, la la la la", chord:["C3","G3","C4","E4"], notes:[["C5",1],["B4",.5],["A4",.5],["G4",1],["A4",1],["G4",1],["F4",.5],["E4",.5],["F4",1],["G4",1],["E4",2],["G4",.5],["A4",.5],["G4",.5],["A4",.5],["G4",.5],["F4",.5],["E4",.5],["D4",.5],["C4",1],["D4",1],["E4",1],["C4",2]]},
   {lyric:"'Tis the season to be jolly — fa la la la la, la la la la", chord:["C3","G3","C4","E4"], notes:[["C5",1],["B4",.5],["A4",.5],["G4",1],["A4",1],["G4",1],["F4",.5],["E4",.5],["F4",1],["G4",1],["E4",2],["G4",.5],["A4",.5],["G4",.5],["A4",.5],["G4",.5],["F4",.5],["E4",.5],["D4",.5],["C4",1],["D4",1],["E4",1],["C4",2]]},
   {lyric:"Don we now our gay apparel — fa la la, la la la, la la la", chord:["F3","A3","C4","F4"], notes:[["C5",1],["B4",.5],["A4",.5],["G4",1],["A4",1],["G4",1],["F4",.5],["E4",.5],["F4",1],["G4",1],["E4",2],["A4",1],["B4",1],["C5",1],["A4",1],["B4",1],["C5",1],["D5",1],["E5",1]]},
   {lyric:"Troll the ancient Yuletide carol — fa la la la la, la la la la", chord:["C3","G3","C4","E4"], notes:[["F5",.5],["E5",.5],["D5",.5],["C5",.5],["B4",1],["A4",1],["B4",1],["G4",2],["G4",.5],["A4",.5],["G4",.5],["A4",.5],["G4",.5],["F4",.5],["E4",.5],["D4",.5],["C4",1],["D4",1],["E4",1],["C4",2]]}
  ]},
{ title:"O Come, All Ye Faithful", year:"c. 1743", tempo:100, by:"John Francis Wade",
  pd:"Written about 1743 — older than copyright itself in most of the world.",
  phrases:[
   {lyric:"O come, all ye faithful, joyful and triumphant", chord:["G3","B3","D4","G4"], notes:[["G4",1],["D4",1],["G4",1],["B4",1],["A4",1],["G4",1],["E4",1],["D4",2],["G4",1]]},
   {lyric:"O come ye, O come ye to Bethlehem", chord:["D3","A3","D4","F#4"], notes:[["A4",1],["D4",1],["A4",1],["B4",1],["A4",1],["G4",1],["F#4",1],["E4",1],["D4",2]]},
   {lyric:"Come and behold Him, born the King of angels", chord:["G3","B3","D4","G4"], notes:[["B4",1],["E4",1],["B4",1],["C5",1],["B4",1],["A4",1],["G4",2],["B4",1],["A4",1],["G4",1],["F#4",1],["E4",1],["D4",2]]},
   {lyric:"O come, let us adore Him, O come, let us adore Him", chord:["C3","G3","C4","E4"], notes:[["G4",1],["B4",1],["A4",1],["G4",1],["E4",1],["D4",2],["G4",1],["B4",1],["A4",1],["G4",1],["E4",1],["D4",2]]},
   {lyric:"O come, let us adore Him — Christ the Lord", chord:["G3","B3","D4","G4"], notes:[["G4",1],["B4",1],["A4",1],["G4",1],["F#4",1],["G4",3]]}
  ]},
{ title:"Angels We Have Heard on High", year:"Traditional French · trans. 1862", tempo:116, by:"Traditional French carol (Gloria)",
  pd:"A traditional French carol; the English translation is from 1862.",
  phrases:[
   {lyric:"Angels we have heard on high, sweetly singing o'er the plains", chord:["G3","B3","D4","G4"], notes:[["D5",1.5],["B4",.5],["G4",1],["B4",1],["D5",2],["D5",1.5],["B4",.5],["G4",1],["B4",1],["D5",2]]},
   {lyric:"And the mountains in reply, echoing their joyous strains", chord:["C3","G3","C4","E4"], notes:[["E5",1.5],["C5",.5],["A4",1],["C5",1],["E5",2],["E5",1.5],["C5",.5],["A4",1],["C5",1],["E5",2]]},
   {lyric:"Gloria in excelsis Deo!", chord:["G3","D4","G4","B4"], notes:[["D5",1],["C5",.5],["B4",.5],["A4",.5],["B4",.5],["C5",.5],["D5",.5],["B4",1],["G4",1],["A4",.5],["B4",.5],["C5",.5],["D5",.5],["G4",2]]},
   {lyric:"Gloria in excelsis Deo!", chord:["G3","B3","D4","G4"], notes:[["D5",1],["C5",.5],["B4",.5],["A4",.5],["B4",.5],["C5",.5],["D5",.5],["B4",1],["G4",1],["A4",1],["B4",1],["D5",1],["G4",2]]}
  ]},
{ title:"Joy to the World", year:"Words 1719 · tune 1839", tempo:120, by:"Words: Isaac Watts · Tune: Lowell Mason, after Handel",
  pd:"Words from 1719, tune from 1839 — both long in the public domain.",
  phrases:[
   {lyric:"Joy to the world! The Lord is come — let earth receive her King", chord:["C3","G3","C4","E4"], notes:[["C5",1],["B4",.5],["A4",.5],["G4",1],["F4",1],["E4",1],["D4",1],["C4",1],["G4",1],["A4",1],["A4",1],["B4",1],["B4",1],["C5",2]]},
   {lyric:"Let every heart prepare Him room, and heaven and nature sing", chord:["C3","G3","C4","E4"], notes:[["C5",1],["C5",1],["D5",1],["C5",1],["B4",1],["A4",1],["G4",1],["F4",1],["E4",1],["C5",1],["C5",1],["D5",1],["C5",1],["B4",1],["A4",1],["G4",1],["F4",1],["E4",1]]},
   {lyric:"And heaven and nature sing, and heaven and nature sing", chord:["F3","A3","C4","F4"], notes:[["D4",1],["D4",1],["E4",1],["F4",1],["F4",1],["E4",1],["D4",1],["D4",1],["E4",1],["F4",1],["E4",1],["D4",1],["C4",1]]},
   {lyric:"And heaven, and heaven and nature sing", chord:["C3","G3","C4","E4"], notes:[["D4",1],["E4",1],["F4",1],["E4",1],["D4",1],["C4",1],["A3",1],["G3",1],["C4",3]]}
  ]},
{ title:"Hark! The Herald Angels Sing", year:"Words 1739 · tune 1840", tempo:108, by:"Words: Charles Wesley · Tune: Felix Mendelssohn",
  pd:"Wesley's words are from 1739; Mendelssohn's tune from 1840.",
  phrases:[
   {lyric:"Hark! The herald angels sing: Glory to the newborn King", chord:["G3","B3","D4","G4"], notes:[["G4",1],["B4",1],["D5",1.5],["D5",.5],["C5",1],["B4",2],["A4",1],["B4",1],["C5",1.5],["C5",.5],["B4",1],["A4",2]]},
   {lyric:"Peace on earth and mercy mild, God and sinners reconciled", chord:["G3","B3","D4","G4"], notes:[["G4",1],["B4",1],["D5",1.5],["D5",.5],["C5",1],["B4",2],["A4",1],["B4",1],["C5",1],["B4",1],["A4",1],["G4",2]]},
   {lyric:"Joyful, all ye nations, rise, join the triumph of the skies", chord:["C3","G3","C4","E4"], notes:[["D5",1],["D5",1],["G5",1.5],["F#5",.5],["E5",1],["D5",2],["C5",1],["C5",1],["E5",1.5],["D5",.5],["C5",1],["B4",2]]},
   {lyric:"With the angelic host proclaim: Christ is born in Bethlehem", chord:["D3","A3","D4","F#4"], notes:[["A4",1],["D5",1],["D5",1.5],["C5",.5],["B4",1],["A4",2],["G4",1],["B4",1],["C5",1],["B4",1],["A4",1],["G4",2]]},
   {lyric:"Hark! The herald angels sing: Glory to the newborn King", chord:["G3","B3","D4","G4"], notes:[["G4",1],["B4",1],["D5",1.5],["D5",.5],["C5",1],["B4",1],["A4",1],["B4",1],["G4",3]]}
  ]},
{ title:"Silent Night", year:"1816 / 1818", tempo:76, by:"Words: Joseph Mohr · Music: Franz Gruber",
  pd:"First performed on Christmas Eve 1818 in Oberndorf, Austria.",
  phrases:[
   {lyric:"Silent night, holy night", chord:["C3","G3","C4","E4"], notes:[["G4",1.5],["A4",.5],["G4",1],["E4",3],["G4",1.5],["A4",.5],["G4",1],["E4",3]]},
   {lyric:"All is calm, all is bright", chord:["F3","A3","C4","F4"], notes:[["D5",2],["D5",1],["B4",3],["C5",2],["C5",1],["G4",3]]},
   {lyric:"Round yon Virgin, Mother and Child", chord:["C3","G3","C4","E4"], notes:[["A4",2],["A4",1],["C5",1.5],["B4",.5],["A4",1],["G4",1.5],["A4",.5],["G4",1],["E4",3]]},
   {lyric:"Holy Infant, so tender and mild", chord:["G3","B3","D4","G4"], notes:[["A4",2],["A4",1],["C5",1.5],["B4",.5],["A4",1],["G4",1.5],["A4",.5],["G4",1],["E4",3]]},
   {lyric:"Sleep in heavenly peace, sleep in heavenly peace", chord:["C3","G3","C4","E4"], notes:[["D5",2],["D5",1],["F5",1.5],["D5",.5],["B4",1],["C5",3],["E5",1],["C5",1.5],["G4",.5],["E4",1],["G4",1.5],["F4",.5],["D4",1],["C4",3]]}
  ]},
{ title:"We Three Kings", year:"1857", tempo:96, by:"John Henry Hopkins Jr.",
  pd:"Words and music both from 1857.",
  phrases:[
   {lyric:"We three kings of Orient are, bearing gifts we traverse afar", chord:["E3","B3","E4","G4"], notes:[["E4",1],["B4",1],["B4",1],["C5",1],["B4",1],["A4",1],["G4",1],["E4",2],["E4",1],["B4",1],["B4",1],["C5",1],["B4",1],["A4",1],["G4",1],["E4",2]]},
   {lyric:"Field and fountain, moor and mountain, following yonder star", chord:["E3","B3","E4","G4"], notes:[["G4",1],["A4",1],["B4",1],["C5",1],["B4",1],["A4",1],["G4",1],["E4",2],["E4",1],["F4",1],["G4",1],["A4",1],["G4",1],["E4",3]]},
   {lyric:"O star of wonder, star of night, star with royal beauty bright", chord:["B3","D4","F#4","B4"], notes:[["B4",1],["B4",1],["B4",1],["B4",1],["A4",1],["G4",1],["A4",1],["B4",2],["B4",1],["B4",1],["B4",1],["B4",1],["A4",1],["G4",1],["A4",1],["B4",2]]},
   {lyric:"Westward leading, still proceeding, guide us to thy perfect light", chord:["E3","B3","E4","G4"], notes:[["G4",1],["G4",1],["A4",1],["A4",1],["B4",1],["B4",1],["C5",1],["B4",1],["A4",1],["G4",1],["F#4",1],["E4",3]]}
  ]},
{ title:"Jingle Bells", year:"1857", tempo:144, by:"James Lord Pierpont",
  pd:"Published in Boston in 1857 as 'The One Horse Open Sleigh'.",
  phrases:[
   {lyric:"Jingle bells, jingle bells, jingle all the way", chord:["C3","G3","C4","E4"], notes:[["E4",1],["E4",1],["E4",2],["E4",1],["E4",1],["E4",2],["E4",1],["G4",1],["C4",1.5],["D4",.5],["E4",4]]},
   {lyric:"Oh, what fun it is to ride in a one-horse open sleigh — hey!", chord:["F3","A3","C4","F4"], notes:[["F4",1],["F4",1],["F4",1.5],["F4",.5],["F4",1],["E4",1],["E4",1],["E4",.5],["E4",.5],["E4",1],["D4",1],["D4",1],["E4",1],["D4",2],["G4",2]]},
   {lyric:"Jingle bells, jingle bells, jingle all the way", chord:["C3","G3","C4","E4"], notes:[["E4",1],["E4",1],["E4",2],["E4",1],["E4",1],["E4",2],["E4",1],["G4",1],["C4",1.5],["D4",.5],["E4",4]]},
   {lyric:"Oh, what fun it is to ride in a one-horse open sleigh", chord:["G3","B3","D4","G4"], notes:[["F4",1],["F4",1],["F4",1.5],["F4",.5],["F4",1],["E4",1],["E4",1],["E4",.5],["E4",.5],["G4",1],["G4",1],["F4",1],["D4",1],["C4",4]]}
  ]}
];

/* ================= The bells ================= */
const NAMES = ["C","C#","D","D#","E","F","F#","G","G#","A","A#","B"];
const midi = n => { const m = /^([A-G]#?)(\d)$/.exec(n); return (parseInt(m[2], 10) + 1) * 12 + NAMES.indexOf(m[1]); };
const RATE = HandbellFoundry.RATE;
const bellsEl = document.getElementById("bells"), bellEls = {};
for (let m = HandbellFoundry.LOW; m <= HandbellFoundry.HIGH; m++) {
  const name = NAMES[m % 12] + (Math.floor(m / 12) - 1), size = 58 - ((m - HandbellFoundry.LOW) * 1.0);
  const b = document.createElement("button");
  b.type = "button"; b.className = "bell"; b.title = "Ring the " + name + " handbell";
  b.setAttribute("aria-label", "Ring the " + name + " handbell");
  b.innerHTML = `<svg viewBox="0 0 60 64" style="height:${Math.max(30, size)}px"><path class="body" d="M26 4h8v5c7 1 11 7 12 15 1 10 3 15 9 20v5H5v-5c6-5 8-10 9-20 1-8 5-14 12-15z"/><path class="lip" d="M5 49h50v4H5z"/><circle cx="30" cy="59" r="4.5" fill="#6d1522"/></svg><small>${name}</small>`;
  b.addEventListener("click", () => { ensureCtx(); whenCast(() => { ring(name, ctx.currentTime + 0.012, 0.82); flash(name); }); });
  bellsEl.appendChild(b); bellEls[name] = b;
}
function flash(name) { const el = bellEls[name]; if (!el) return; el.classList.remove("rung"); void el.offsetWidth; el.classList.add("rung"); }

const wobble = (i, k) => { const s = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return s - Math.floor(s); };

let ctx = null, master = null, dry = null, hall = null, cast = {}, hallIR = null, ready = false, wanting = [];
const voices = {};
const foundrySrc = document.getElementById("foundry").textContent;

function takeCast(d) {
  if (d.hall) hallIR = d.hall;
  else cast[d.midi] = d.buf;
  if (!ready && hallIR && Object.keys(cast).length === 37) {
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
  const worker = new Worker(URL.createObjectURL(new Blob([foundrySrc + job], { type: "text/javascript" })));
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
  if (ctx) { if (ctx.state === "suspended") ctx.resume(); return; }
  if (navigator.audioSession) try { navigator.audioSession.type = "playback"; } catch { /* not supported */ }
  ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: "interactive" });
  master = node("Gain", { gain: 0.92 });
  dry = node("Gain", { gain: 0.84 });
  const hp = node("BiquadFilter", { type: "highpass", frequency: 72, Q: 0.7 });
  const body = node("BiquadFilter", { type: "peaking", frequency: 280, Q: 0.8, gain: -1.6 });
  const presence = node("BiquadFilter", { type: "peaking", frequency: 2800, Q: 0.9, gain: 1.8 });
  const air = node("BiquadFilter", { type: "highshelf", frequency: 7200, gain: -1.4 });
  const comp = node("DynamicsCompressor", { threshold: -18, knee: 14, ratio: 2.4, attack: 0.012, release: 0.2 });
  const lift = node("Gain", { gain: 1.16 });
  hall = node("Convolver", { normalize: false });
  const wet = node("Gain", { gain: 0.30 });
  chain(dry, hp, body, presence, air);
  air.connect(comp);
  chain(dry, hall, wet); wet.connect(comp);
  chain(comp, lift, master, ctx.destination);
  whenCast(() => {
    hall.buffer = resampleHall(hallIR, ctx.sampleRate);
    for (const m of Object.keys(cast)) {
      const buf = ctx.createBuffer(1, cast[m].length, RATE);
      buf.copyToChannel(cast[m], 0);
      cast[m] = buf;
    }
  });
}

function dampVoice(name, when, fade = 0.05) {
  const v = voices[name];
  if (!v) return;
  try {
    v.g.gain.cancelScheduledValues(when);
    v.g.gain.setTargetAtTime(0, when, fade / 3);
    v.s.stop(when + fade + 0.04);
  } catch { /* already stopped */ }
  delete voices[name];
}

function ring(name, when, vel, dampAfter) {
  if (!ctx || !cast[midi(name)] || !(cast[midi(name)] instanceof AudioBuffer)) return;
  dampVoice(name, when, 0.045);
  const m = midi(name);
  const pan = ((m - HandbellFoundry.LOW) / (HandbellFoundry.HIGH - HandbellFoundry.LOW) - 0.5) * 1.28;
  const bright = m >= 72 ? 0.92 : m <= 52 ? 1.04 : 1;
  const s = node("BufferSource", { buffer: cast[m] });
  const g = node("Gain", { gain: Math.max(0.0001, vel * bright) });
  const p = node("StereoPanner", { pan });
  chain(s, g, p, dry);
  s.start(when);
  voices[name] = { s, g };
  s.onended = () => { if (voices[name] && voices[name].s === s) delete voices[name]; g.disconnect(); p.disconnect(); };
  if (dampAfter > 0) dampLater(name, when + dampAfter, 0.07);
}
function dampLater(name, when, fade) {
  const v = voices[name];
  if (!v) return;
  try {
    v.g.gain.setTargetAtTime(0, when, fade / 3);
    v.s.stop(when + fade + 0.05);
  } catch { /* already stopped */ }
}

/* ================= The concert ================= */
let playing = false, paused = false, timer = 0, queue = [], qpos = 0, lyricPos = 0, songIdx = -1, concert = false;
let audioOrigin = 0, totalDur = 0, frozen = 0, pendingStart = null;
const $ = id => document.getElementById(id);
const cardsEl = $("cards");
SONGS.forEach((s, i) => {
  const beats = s.phrases.reduce((a, p) => a + p.notes.reduce((x, n) => x + n[1], 0), 0);
  const mins = Math.round(beats / s.tempo * 60);
  const c = document.createElement("div"); c.className = "card"; c.id = "card" + i;
  c.innerHTML = `<h3>${i + 1}. ${s.title}</h3><p class="meta">${s.by}<br>${s.year} · about ${Math.floor(mins / 60)}:${String(mins % 60).padStart(2, "0")}</p><p class="pd">${s.pd}</p><button class="btn play" type="button">Ring this carol</button>`;
  c.querySelector("button").addEventListener("click", () => startSong(i, false));
  cardsEl.appendChild(c);
});

function uniqueChord(chord) {
  const seen = new Set(), out = [];
  for (const n of chord) if (!seen.has(n)) { seen.add(n); out.push(n); }
  return out.sort((a, b) => midi(a) - midi(b));
}

function buildQueue(i) {
  const s = SONGS[i], spb = 60 / s.tempo, notes = [], lyrics = [];
  let t = 0, beat = 0;
  s.phrases.forEach((p, pi) => {
    lyrics.push({ at: t, lyric: p.lyric });
    const chord = uniqueChord(p.chord);
    const phraseBeats = p.notes.reduce((a, n) => a + n[1], 0);
    chord.forEach((n, k) => notes.push({
      at: t + k * 0.052, note: n, vel: 0.24 + (k === 0 ? 0.06 : 0), chord: true, damp: 0
    }));
    if (phraseBeats >= 10) {
      const mid = t + phraseBeats * spb * 0.5;
      chord.forEach((n, k) => notes.push({
        at: mid + k * 0.05, note: n, vel: 0.18 + (k === 0 ? 0.04 : 0), chord: true, damp: 0
      }));
    }
    p.notes.forEach(([n, b], ni) => {
      const dur = b * spb;
      const phraseShape = 0.94 + 0.08 * Math.sin(Math.PI * (ni + 0.5) / p.notes.length);
      const accent = (ni === 0 ? 1.08 : 1) * (beat % 2 === 0 ? 1.03 : 0.97);
      const human = (wobble(pi * 40 + ni, 1) - 0.5) * 0.008;
      const velJ = 0.96 + wobble(pi * 40 + ni, 2) * 0.08;
      notes.push({
        at: Math.max(0, t + human),
        note: n,
        duration: dur,
        vel: 0.74 * phraseShape * accent * velJ,
        chord: false,
        damp: dur < 0.50 ? dur * 0.90 : 0
      });
      t += dur; beat += b;
    });
    t += spb * 0.55;
  });
  notes.sort((a, b) => a.at - b.at);
  // A rolled chord can reach a bell already carrying the tune. Re-striking
  // that bell would damp the louder melody and replace it with a quiet pad.
  const melody = notes.filter(ev => !ev.chord);
  const strikes = notes.filter(ev => !ev.chord || !melody.some(m =>
    m.note === ev.note && m.at - 0.004 <= ev.at && ev.at < m.at + m.duration
  ));
  return { notes: strikes, lyrics, dur: t };
}

function songTime() {
  if (!ctx) return 0;
  if (paused) return frozen;
  return Math.max(0, ctx.currentTime - audioOrigin);
}

function hushVoices(when) {
  for (const name of Object.keys(voices)) dampVoice(name, when, 0.08);
}

function startSong(i, inConcert) {
  ensureCtx();
  $("nowline").textContent = ready ? "Now ringing: " + SONGS[i].title : "Tuning the bells…";
  $("concert").hidden = true; $("pause").hidden = false; $("stop").hidden = false; $("pause").textContent = "Pause";
  pendingStart = () => beginSong(i, inConcert);
  whenCast(() => { if (pendingStart) { const go = pendingStart; pendingStart = null; go(); } });
}

function beginSong(i, inConcert) {
  stop(false, true);
  songIdx = i; concert = inConcert;
  const s = SONGS[i], built = buildQueue(i);
  queue = built.notes; totalDur = built.dur; qpos = 0; lyricPos = 0;
  playing = true; paused = false;
  audioOrigin = ctx.currentTime + 0.09;
  document.querySelectorAll(".card").forEach(c => c.classList.remove("playing"));
  $("card" + i).classList.add("playing");
  $("songtitle").textContent = s.title + " — " + s.year;
  $("nowline").textContent = "Now ringing: " + s.title + " (" + s.by + ")";
  $("lyric").textContent = built.lyrics[0].lyric;
  $("concert").hidden = true; $("pause").hidden = false; $("stop").hidden = false; $("pause").textContent = "Pause";
  beginSong.lyrics = built.lyrics;
  tick();
}

function scheduleNotes(until) {
  while (qpos < queue.length && queue[qpos].at <= until) {
    const ev = queue[qpos++];
    const when = Math.max(ctx.currentTime + 0.004, audioOrigin + ev.at);
    ring(ev.note, when, ev.vel, ev.damp);
    const delay = Math.max(0, (when - ctx.currentTime) * 1000);
    setTimeout(() => flash(ev.note), delay);
  }
}

function tick() {
  if (!playing) return;
  const elapsed = songTime();
  const lyrics = beginSong.lyrics || [];
  while (lyricPos < lyrics.length && lyrics[lyricPos].at <= elapsed) {
    $("lyric").textContent = lyrics[lyricPos++].lyric;
  }
  if (!paused) scheduleNotes(elapsed + 0.22);
  $("bar").style.width = Math.min(100, elapsed / totalDur * 100) + "%";
  if (elapsed >= totalDur + 1.15) {
    if (concert && songIdx < SONGS.length - 1) { startSong(songIdx + 1, true); return; }
    stop(true);
    $("nowline").textContent = concert ? "That's the concert — Merry Christmas! Tap any carol to hear it again." : "Finished. Pick another carol, or play the whole concert.";
    $("lyric").textContent = "— Merry Christmas —";
    return;
  }
  timer = requestAnimationFrame(tick);
}

function stop(finished, keepButtons) {
  playing = false; paused = false; pendingStart = keepButtons ? pendingStart : null;
  if (timer) cancelAnimationFrame(timer);
  if (ctx) hushVoices(ctx.currentTime);
  if (!keepButtons) {
    $("concert").hidden = false; $("pause").hidden = true; $("stop").hidden = true;
  }
  if (!finished) {
    $("bar").style.width = "0%";
    document.querySelectorAll(".card").forEach(c => c.classList.remove("playing"));
  }
}

$("concert").addEventListener("click", () => startSong(0, true));
$("stop").addEventListener("click", () => {
  stop(false);
  $("nowline").textContent = "Stopped. The bells are waiting.";
  $("lyric").textContent = "—";
  $("songtitle").textContent = "The Choir of Thirty-Seven Bells";
});
$("pause").addEventListener("click", () => {
  if (!playing) return;
  if (!paused) {
    paused = true; frozen = songTime(); cancelAnimationFrame(timer);
    if (ctx) ctx.suspend();
    $("pause").textContent = "Resume";
  } else {
    paused = false;
    $("pause").textContent = "Pause";
    if (ctx) ctx.resume();
    tick();
  }
});

whenCast(() => {
  if ($("nowline").textContent === "The bells are tuned and waiting.") return;
});
$("nowline").textContent = "Tuning the bells…";
whenCast(() => { if (!playing) $("nowline").textContent = "The bells are tuned and waiting."; });
