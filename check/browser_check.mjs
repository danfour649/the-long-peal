/* Load the concert page in Chrome, wait for the foundry, play a carol, and report UI/audio state. */
import { spawn } from "child_process";
import fs from "fs";
import http from "http";
import os from "node:os";
import path from "node:path";
import { once } from "node:events";
import { setTimeout as sleep } from "node:timers/promises";

const html = fs.readFileSync(new URL("../index.html", import.meta.url));
const server = http.createServer((req, res) => {
  res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
  res.end(html);
});
const profile = fs.mkdtempSync(path.join(os.tmpdir(), "handbells-"));
const binary = process.env.CHROME_BIN || (fs.existsSync("/usr/bin/chromium") ? "chromium" : "google-chrome");
const chrome = spawn(binary, [
  "--headless=new", "--disable-gpu", "--no-sandbox", "--autoplay-policy=no-user-gesture-required",
  "--remote-debugging-port=0", `--user-data-dir=${profile}`, "about:blank"
], { stdio: "ignore" });

async function waitForPage() {
  const file = path.join(profile, "DevToolsActivePort");
  for (let i = 0; i < 100; i++) {
    if (chrome.exitCode !== null) throw new Error(`${binary} exited with code ${chrome.exitCode}`);
    if (fs.existsSync(file)) {
      const port = parseInt(fs.readFileSync(file, "utf8"), 10);
      const response = await fetch(`http://127.0.0.1:${port}/json/list`);
      const page = (await response.json()).find(t => t.type === "page");
      if (page) return page;
    }
    await sleep(100);
  }
  throw new Error("chrome debugger did not start");
}

class Cdp {
  constructor(ws) { this.ws = ws; this.id = 0; this.pending = new Map(); this.events = [];
    ws.addEventListener("message", ev => {
      const msg = JSON.parse(ev.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(JSON.stringify(msg.error)));
        else resolve(msg.result);
      } else if (msg.method) this.events.push(msg);
    });
  }
  send(method, params = {}) {
    const id = ++this.id;
    this.ws.send(JSON.stringify({ id, method, params }));
    return new Promise((resolve, reject) => this.pending.set(id, { resolve, reject }));
  }
}

async function connect(url) {
  const ws = new WebSocket(url);
  await new Promise((resolve, reject) => { ws.addEventListener("open", resolve); ws.addEventListener("error", reject); });
  return new Cdp(ws);
}

const failures = [];
try {
  await once(chrome, "spawn");
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const page = await waitForPage();
  const cdp = await connect(page.webSocketDebuggerUrl);
  await cdp.send("Runtime.enable");
  await cdp.send("Page.enable");
  const url = `http://127.0.0.1:${server.address().port}/`;
  await cdp.send("Page.navigate", { url });
  const evalJs = async expression => {
    const r = await cdp.send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.text + " " + (r.exceptionDetails.exception?.description || ""));
    return r.result.value;
  };

  const waitFor = async expression => {
    for (let i = 0; i < 250; i++) {
      if (await evalJs(expression)) return;
      await sleep(100);
    }
    throw new Error("Timed out waiting for " + expression);
  };

  await waitFor(`document.getElementById('nowline')?.textContent.includes('tuned and waiting')`);
  if (await evalJs("document.querySelectorAll('#bells .bell').length") !== 37) failures.push("expected 37 bells");
  if (await evalJs("document.querySelectorAll('#cards .card').length") !== 10) failures.push("expected 10 cards");
  if (await evalJs("document.querySelectorAll('#parlour .ringer').length") !== 7) failures.push("expected 7 ringers");
  if (await evalJs("!!document.querySelector('#parlour .tree')") !== true) failures.push("christmas tree missing");
  if (await evalJs("document.body.innerText.includes('Choir of Thirty-Seven') && document.querySelector('#bells').getBoundingClientRect().width > 2")) failures.push("bell chart still visible");

  for (const width of [320, 390, 768, 1024, 1440]) {
    await cdp.send("Emulation.setDeviceMetricsOverride", { width, height: 800, deviceScaleFactor: 1, mobile: width < 768 });
    const layout = await evalJs(`({
      overflow: document.documentElement.scrollWidth > innerWidth + 1,
      concert: document.getElementById("concert").getBoundingClientRect().height,
      chip: Math.min(...Array.from(document.querySelectorAll(".chip"), b => b.getBoundingClientRect().height)),
      scene: document.getElementById("parlour").getBoundingClientRect().width,
      notesTop: document.getElementById("notes").getBoundingClientRect().top,
      sceneBottom: document.getElementById("scene").getBoundingClientRect().bottom,
      view: innerHeight
    })`);
    if (layout.overflow || layout.concert < 44 || layout.chip < 44 || layout.scene < Math.min(width - 48, 640)) failures.push("layout at " + width + "px: " + JSON.stringify(layout));
    if (layout.notesTop + 40 < layout.sceneBottom) failures.push("notes are not below the animation at " + width + "px");
    if (width <= 390 && layout.notesTop < layout.view * 0.78) failures.push("about copy is not below the fold on a phone at " + width + "px: " + layout.notesTop);
  }
  await cdp.send("Emulation.clearDeviceMetricsOverride");

  const origins = await evalJs(`Array.from(document.querySelectorAll("a"), a => a.href)`);
  for (const link of ["https://willh258-stack.github.io/the-long-peal/", "https://github.com/willh258-stack/the-long-peal"]) {
    if (!origins.includes(link)) failures.push("page does not link to " + link);
  }

  // The music itself is checked in score_check.mjs; here, that the page can ring it.
  const scoreErrors = await evalJs(`SONGS.flatMap((song, i) => {
    const { notes } = scoreOf(i), errors = [];
    if (!notes.length || notes.some(ev => !bellEls[ev.note] || !cast[ev.midi])) errors.push(song.title + ": unknown bell");
    if (!/\\d:\\d\\d$/.test(document.querySelector("#card" + i + " .meta").textContent)) errors.push(song.title + ": no running time");
    return errors;
  })`);
  failures.push(...scoreErrors);

  await evalJs(`(() => {
    $("concert").click();
    const meter = ctx.createAnalyser();
    master.connect(meter);
    const samples = new Float32Array(meter.fftSize);
    window.hasSound = () => {
      meter.getFloatTimeDomainData(samples);
      return samples.some(x => Math.abs(x) > 0.005);
    };
  })()`);
  await waitFor("songTime() > 0.5 && hasSound()");
  const playing = await evalJs(`({
    now: document.getElementById('nowline').textContent,
    lyric: document.getElementById('lyric').textContent,
    song: document.getElementById('songtitle').textContent,
    pauseHidden: document.getElementById('pause').hidden,
    stopHidden: document.getElementById('stop').hidden,
    concertHidden: document.getElementById('concert').hidden,
    bar: document.getElementById('bar').style.width,
    playingCard: !!document.querySelector('.card.playing'),
    audio: typeof AudioContext !== 'undefined'
  })`);
  if (!playing.now.startsWith("Now ringing:")) failures.push("concert did not start: " + playing.now);
  if (!playing.lyric || playing.lyric === "—") failures.push("lyric did not appear");
  if (playing.pauseHidden || playing.stopHidden || !playing.concertHidden) failures.push("transport buttons wrong while playing");
  if (!playing.playingCard) failures.push("playing card not highlighted");

  const frozenAt = await evalJs(`($("pause").click(), songTime())`);
  if (frozenAt < 0.5) failures.push("pause lost the playback position");
  if (await evalJs("voices.size || !!document.querySelector('.bell.rung')")) failures.push("bells still ringing after pause");
  await sleep(2600);   // the hall takes a moment to fall silent
  if (await evalJs("hasSound() || !!document.querySelector('.bell.rung')")) failures.push("strikes continued after pause");
  await evalJs("bellEls.C6.click()");
  await waitFor("hasSound() && bellEls.C6.classList.contains('rung')");
  await sleep(500);
  if (await evalJs("songTime()") !== frozenAt) failures.push("tapping a bell moved the paused concert");
  const paused = await evalJs(`document.getElementById('pause').textContent`);
  if (paused !== "Resume") failures.push("pause did not switch to Resume");
  const resumedAt = await evalJs(`($("pause").click(), songTime())`);
  if (Math.abs(resumedAt - frozenAt) > 0.1) failures.push("resume skipped or repeated notes");
  await waitFor(`songTime() > ${frozenAt + 0.4} && (!!document.querySelector('.rung:not([title*="C6"])') || !!document.querySelector('.ringer.rung'))`);
  const resumed = await evalJs(`({ pause: document.getElementById('pause').textContent, now: document.getElementById('nowline').textContent })`);
  if (resumed.pause !== "Pause") failures.push("resume did not restore Pause");

  await evalJs(`document.getElementById('stop').click()`);
  await sleep(2600);
  if (await evalJs("hasSound() || !!document.querySelector('.bell.rung')")) failures.push("strikes continued after stop");
  const stopped = await evalJs(`({
    now: document.getElementById('nowline').textContent,
    concertHidden: document.getElementById('concert').hidden,
    lyric: document.getElementById('lyric').textContent
  })`);
  if (stopped.concertHidden) failures.push("concert button stayed hidden after stop");
  if (!stopped.now.startsWith("Stopped")) failures.push("stop message missing: " + stopped.now);

  await evalJs(`document.querySelector('#card7 button').click()`);
  await waitFor("songTime() > 0.2 && hasSound()");
  if (await evalJs("$('lyric').textContent") !== "♪") failures.push("the introduction should show no words");
  await waitFor("$('lyric').textContent === SONGS[7].order[1][1]");
  const silent = await evalJs(`({ now: document.getElementById('nowline').textContent, lyric: document.getElementById('lyric').textContent, song: document.getElementById('songtitle').textContent })`);
  if (!silent.song.includes("Silent Night")) failures.push("Silent Night did not start: " + silent.song);
  if (!silent.lyric.toLowerCase().includes("silent night")) failures.push("Silent Night lyric missing: " + silent.lyric);

  await waitFor("$('lyric').textContent === SONGS[7].order[2][1]");

  // Backgrounding must hush the choir instead of letting a starved context crackle.
  const held = await evalJs(`(() => {
    const before = songTime();
    Object.defineProperty(document, "hidden", { configurable: true, get: () => true });
    Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "hidden" });
    document.dispatchEvent(new Event("visibilitychange"));
    return { before, paused, voices: voices.size, gain: master.gain.value };
  })()`);
  await sleep(180);
  const hidden = await evalJs(`({ state: ctx.state, gain: master.gain.value, voices: voices.size, time: songTime() })`);
  if (hidden.voices) failures.push("voices still booked while the page is hidden");
  if (hidden.gain > 0.05) failures.push("master did not fade out when hidden: " + hidden.gain);
  await sleep(400);
  const stillHeld = await evalJs("songTime()");
  if (Math.abs(stillHeld - held.before) > 0.15) failures.push("concert kept advancing while hidden");
  await evalJs(`(() => {
    Object.defineProperty(document, "hidden", { configurable: true, get: () => false });
    Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "visible" });
    document.dispatchEvent(new Event("visibilitychange"));
  })()`);
  await waitFor(`ctx.state === "running" && songTime() > ${held.before + 0.25} && hasSound()`);
  const back = await evalJs(`({ time: songTime(), gain: master.gain.value, paused })`);
  if (back.paused) failures.push("concert stayed paused after returning to the tab");
  if (back.time + 0.05 < held.before) failures.push("returning to the tab jumped the concert backwards");

  // Strikes are booked a few seconds at a time, and the next batch must be booked by
  // the audio clock before the last one runs out.
  const margin = await evalJs(`new Promise(done => {
    const first = booked, from = songTime(), look = () => {
      if (booked === score.notes.length || booked > first && songTime() > from + horizon) return done(true);
      if (score.notes[booked].at < songTime() + 1) return done(false);
      setTimeout(look, 50);
    };
    look();
  })`);
  if (!margin) failures.push("the choir ran out of booked strikes");

  // Shorten the first two scores in this tab to exercise both end paths.
  // With no animation frames, the audio clock must still advance the concert.
  await evalJs(`(() => {
    $("stop").click();
    window.requestAnimationFrame = () => 0;
    for (const song of SONGS.slice(0, 2)) {
      song.order = song.order.slice(1, 2);
      Object.assign(song, { pickup: 1, tempo: 480 });
    }
    scores.length = 0;
    $("concert").click();
  })()`);
  await waitFor("$('card1').classList.contains('playing') && hasSound()");
  await evalJs("$('card0').querySelector('button').click()");
  await waitFor("$('nowline').textContent.startsWith('Finished.')");
  if (await evalJs("!!document.querySelector('.playing') || $('concert').hidden")) failures.push("finished state not cleared");

  // Exercise the main-thread fallback and an early play request, then render
  // the actual production graph (including damping, EQ, hall and compressor).
  await cdp.send("Page.addScriptToEvaluateOnNewDocument", { source: `
    window.Worker = undefined;
    window.AudioContext = function () {
      const offline = new OfflineAudioContext(2, 8 * 48000, 48000);
      // Only startRendering() can start the offline clock.
      offline.resume = async () => {};
      return offline;
    };
    document.addEventListener("DOMContentLoaded", () => {
      document.getElementById("concert").click();
      document.getElementById("stop").click();
      document.querySelector("#card9 button").click();
    });
  ` });
  await cdp.send("Page.navigate", { url: url + "?offline" });
  await waitFor("location.search === '?offline' && !!document.querySelector('#card9.playing')");
  const mix = await evalJs(`(async () => {
    const buffer = await ctx.startRendering();
    return [0, 1].map(channel => {
      const samples = buffer.getChannelData(channel);
      let peak = 0, energy = 0;
      for (const x of samples) {
        peak = Math.max(peak, Math.abs(x));
        energy += x * x;
      }
      return { peak, rms: Math.sqrt(energy / samples.length) };
    });
  })()`);
  if (mix.some(c => !(c.peak < 0.99 && c.rms > 0.02))) failures.push("invalid stereo output: " + JSON.stringify(mix));

  const exceptions = cdp.events.filter(e => e.method === "Runtime.exceptionThrown").map(e => e.params.exceptionDetails?.exception?.description || e.params.exceptionDetails?.text);
  if (exceptions.length) failures.push("page exceptions: " + exceptions.join(" | "));

  const report = { ok: failures.length === 0, failures, playing, paused, resumed, stopped, silent, mix, exceptions };
  console.log(JSON.stringify(report, null, 2));
  process.exitCode = report.ok ? 0 : 1;
} finally {
  server.close();
  if (chrome.pid && chrome.exitCode === null && chrome.signalCode === null) {
    const exited = once(chrome, "exit");
    chrome.kill("SIGTERM");
    await exited;
  }
  // Chrome's helpers can outlive it for a moment and keep writing here. A leftover
  // temporary folder must not hide the result of the check.
  try { fs.rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 }); }
  catch (e) { console.error("could not remove " + profile + ": " + e.code); }
}
