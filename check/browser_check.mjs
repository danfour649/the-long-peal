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
  if (await evalJs("document.querySelectorAll('#parlour .ringer').length") !== 12) failures.push("expected twelve ringers");
  if (await evalJs("document.querySelectorAll('#parlour .handbell').length") !== 37) failures.push("expected all 37 bells on the tables");
  if (await evalJs("!!document.querySelector('#parlour .tree')") !== true) failures.push("christmas tree missing");
  if (await evalJs("document.querySelectorAll('#parlour .bulb').length") !== 37) failures.push("expected a light on the tree for each bell");
  if (await evalJs("document.querySelector('#bells').getBoundingClientRect().width > 2")) failures.push("bell buttons show while nobody is using them");
  if (await evalJs("document.querySelectorAll('#bells .bell[tabindex=\"0\"]').length") !== 1) failures.push("the bell buttons should be a single tab stop");

  // A tappable SVG alone is insufficient. Check for painted brass under
  // each target, including after the two-row layout changes on rotation.
  await evalJs(`window.bellsVisible = () => {
    const canvas = document.querySelector("#scene .rank");
    const rect = canvas.getBoundingClientRect();
    const context = canvas.getContext("2d");
    return Array.from(document.querySelectorAll(".handbell .hit")).every(hit => {
      const box = hit.getBoundingClientRect();
      const x = box.left + box.width / 2, y = box.bottom - 7;   // just above the rim
      const [r,g,b,a] = context.getImageData((x-rect.left)*canvas.width/rect.width,
        (y-rect.top)*canvas.height/rect.height,1,1).data;
      return a > 180 && r > 40;
    });
  }; true`);
  await waitFor("bellsVisible()");

  // The part of the drawing a ringer's own hands move in, and how much of it changes
  // over half a second. Glints are ignored: only the shapes count.
  await evalJs(`(() => {
    const canvas = document.querySelector("#scene .hands");
    window.reach = i => {
      const box = document.querySelectorAll(".ringer .hit")[i].getBoundingClientRect(), host = canvas.getBoundingClientRect();
      const k = canvas.width / host.width, x = Math.max(0, box.left - host.left);
      const data = canvas.getContext("2d").getImageData(x * k, (box.top - host.top) * k, box.width * k, box.height * k).data;
      return data.filter((v, at) => at % 4 === 3);
    };
    window.handsMoved = (from, act) => new Promise(done => {
      const rest = from.map(reach), most = from.map(() => 0), start = performance.now();
      act();
      const look = () => {
        from.forEach((i, n) => {
          const now = reach(i);
          most[n] = Math.max(most[n], now.reduce((sum, v, at) => sum + (Math.abs(v - rest[n][at]) > 160), 0) / now.length);
        });
        if (performance.now() - start < 500) requestAnimationFrame(look); else done(most);
      };
      requestAnimationFrame(look);
    });
    // Nothing is ever drawn round a ringer: no frame, no fill.
    window.boxes = () => Array.from(document.querySelectorAll("#parlour .hit")).filter(hit => {
      const s = getComputedStyle(hit), o = getComputedStyle(hit.parentNode);
      return s.stroke !== "none" || !["transparent", "rgba(0, 0, 0, 0)"].includes(s.fill) || o.outlineStyle !== "none";
    }).length;
  })()`);

  // Phones upright (with the browser's bars showing) and on their side, tablets, computers.
  for (const [width, height] of [[320, 568], [390, 664], [412, 800], [844, 390], [768, 1024], [1024, 768], [1440, 900]]) {
    const at = width + "x" + height;
    await cdp.send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: Math.min(width, height) < 768 });
    await waitFor(`innerWidth === ${width} && innerHeight === ${height} &&
      $("parlour").viewBox.baseVal.width === $("parlour").clientWidth &&
      $("parlour").viewBox.baseVal.height === $("parlour").clientHeight`);
    if (!await evalJs("bellsVisible()")) failures.push("missing or obscured bell at " + at);
    const layout = await evalJs(`({
      overflow: document.documentElement.scrollWidth > innerWidth + 1,
      concert: document.getElementById("concert").getBoundingClientRect().height,
      chip: Math.min(...Array.from(document.querySelectorAll(".chip"), b => b.getBoundingClientRect().height)),
      scene: document.getElementById("parlour").getBoundingClientRect().width,
      sceneHeight: document.getElementById("parlour").getBoundingClientRect().height,
      box: document.getElementById("parlour").viewBox.baseVal.width / document.getElementById("parlour").viewBox.baseVal.height,
      ringer: Math.min(...Array.from(document.querySelectorAll(".ringer .hit"), b => b.getBoundingClientRect().width)),
      bells: document.querySelectorAll(".handbell").length,
      play: document.getElementById("concert").getBoundingClientRect().bottom,
      origins: Array.from(document.querySelectorAll("#origin a"), a => ({ href: a.href, bottom: a.getBoundingClientRect().bottom, height: a.getBoundingClientRect().height })),
      title: document.querySelector("#scene header").getBoundingClientRect().bottom,
      hats: Math.min(...Array.from(document.querySelectorAll(".ringer .hit"), b => b.getBoundingClientRect().top)),
      sides: Array.from(document.querySelectorAll(".ringer .hit"), b => b.getBoundingClientRect()).every(b => b.left > -8 && b.right < document.getElementById("scene").getBoundingClientRect().right + 8),
      picture: getComputedStyle(document.getElementById("scene")).backgroundSize.split(" ").map(parseFloat),
      upright: document.getElementById("scene").classList.contains("upright"),
      notesTop: document.getElementById("notes").getBoundingClientRect().top,
      sceneBottom: document.getElementById("scene").getBoundingClientRect().bottom,
      view: innerHeight
    })`);
    if (layout.overflow || layout.concert < 44 || layout.chip < 44 || layout.ringer < 44 || width < height && layout.scene < Math.min(width - 48, 640)) failures.push("layout at " + at + ": " + JSON.stringify(layout));
    if (Math.abs(layout.box / (layout.scene / layout.sceneHeight) - 1) > 0.02) failures.push("the room does not fill its frame at " + at);
    if (Math.abs(layout.picture[0] / layout.picture[1] / (layout.upright ? 1080 / 1404 : 1280 / 720) - 1) > 0.005) failures.push("the picture is stretched at " + at);
    if (layout.title > layout.hats + 4) failures.push("the title covers the ringers at " + at + ": " + layout.title + " over " + layout.hats);
    if (!layout.sides) failures.push("a ringer is cut off at " + at);
    if (layout.play > height || layout.sceneBottom > height) failures.push("the scene and Play are not both on the first screen at " + at + ": " + JSON.stringify(layout));
    if (layout.notesTop < layout.view * 0.9) failures.push("about copy is not below the fold at " + at + ": " + layout.notesTop);
    // The project this one is forked from is named before anything else on the page.
    for (const link of ["https://willh258-stack.github.io/the-long-peal/", "https://github.com/willh258-stack/the-long-peal"]) {
      const a = layout.origins.find(o => o.href === link);
      if (!a || a.bottom > 60 || a.height < 44) failures.push("no prominent link to " + link + " at " + at);
    }
  }
  await cdp.send("Emulation.clearDeviceMetricsOverride");

  // The music itself is checked in score_check.mjs; here, that the page can ring it.
  const scoreErrors = await evalJs(`SONGS.flatMap((song, i) => {
    const { notes } = scoreOf(i), errors = [];
    if (!notes.length || notes.some(ev => !bellEls[ev.note] || !cast[ev.midi])) errors.push(song.title + ": unknown bell");
    if (!/\\d:\\d\\d$/.test(document.querySelector("#card" + i + " small").textContent)) errors.push(song.title + ": no running time");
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
    bar: document.getElementById('bar').getBoundingClientRect().width,
    playingCard: !!document.querySelector('.card.playing'),
    audio: typeof AudioContext !== 'undefined'
  })`);
  if (!playing.now.startsWith("Now ringing:")) failures.push("concert did not start: " + playing.now);
  if (!playing.lyric || playing.lyric === "—") failures.push("lyric did not appear");
  if (playing.pauseHidden || playing.stopHidden || !playing.concertHidden) failures.push("transport buttons wrong while playing");
  if (!playing.playingCard) failures.push("playing card not highlighted");

  const frozenAt = await evalJs(`($("pause").click(), songTime())`);
  if (frozenAt < 0.5) failures.push("pause lost the playback position");
  if (await evalJs("voices.size || !!document.querySelector('.rung')")) failures.push("bells still ringing after pause");
  await sleep(2600);   // the hall takes a moment to fall silent
  if (await evalJs("hasSound() || !!document.querySelector('.rung')")) failures.push("strikes continued after pause");
  await evalJs("bellEls.C6.click()");
  await waitFor("hasSound() && bellEls.C6.classList.contains('rung')");
  // The picture answers too: the smallest bell swings, and the highest light on the tree glows.
  await evalJs("bellEls.C6.click()");
  await waitFor("document.querySelectorAll('.handbell')[36].classList.contains('rung') && document.querySelectorAll('.bulb')[36].firstElementChild.getAttribute('r') > 5");
  await evalJs("document.querySelector('.ringer').dispatchEvent(new MouseEvent('click'))");
  await waitFor("bellEls.C3.classList.contains('rung')");
  await sleep(1500);
  // The hands do the ringing: the ringer who has the bell swings it, and nobody else stirs.
  for (const [bell, who] of [["C3", 0], ["D3", 0], ["F4", 5], ["C6", 11]]) {
    const others = [0, 5, 11].filter(i => i !== who);
    const moved = await evalJs(`handsMoved(${JSON.stringify([who, ...others])}, () => bellEls["${bell}"].click())`);
    if (moved[0] < 0.01) failures.push("no hand moved to ring " + bell + ": " + moved[0]);
    if (moved[1] > 0.002 || moved[2] > 0.002) failures.push("other hands moved for " + bell + ": " + moved);
    if (await evalJs("boxes()")) failures.push("a box is drawn round a ringer or a bell");
    await sleep(900);
  }
  // For anyone who has asked for less motion, the bells only glint.
  await cdp.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
  const calm = await evalJs(`handsMoved([0], () => bellEls.C3.click())`);
  if (calm[0] > 0.002) failures.push("the hands move under reduced motion: " + calm[0]);
  await cdp.send("Emulation.setEmulatedMedia", { features: [] });
  await cdp.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Tab", code: "Tab", windowsVirtualKeyCode: 9 });
  await evalJs(`document.querySelector(".ringer").focus()`);
  if (await evalJs("boxes()")) failures.push("keyboard focus draws a box round a ringer");
  if (await evalJs(`getComputedStyle(document.querySelector(".ringer .range")).opacity`) !== "1") failures.push("keyboard focus does not name the ringer's bells");
  await evalJs("document.activeElement.blur()");
  if (await evalJs("songTime()") !== frozenAt) failures.push("tapping a bell moved the paused concert");
  const paused = await evalJs(`document.getElementById('pause').textContent`);
  if (paused !== "Resume") failures.push("pause did not switch to Resume");
  const resumedAt = await evalJs(`($("pause").click(), songTime())`);
  if (Math.abs(resumedAt - frozenAt) > 0.1) failures.push("resume skipped or repeated notes");
  await waitFor(`songTime() > ${frozenAt + 0.4} && !!document.querySelector('.ringer.rung')`);
  const resumed = await evalJs(`({ pause: document.getElementById('pause').textContent, now: document.getElementById('nowline').textContent })`);
  if (resumed.pause !== "Pause") failures.push("resume did not restore Pause");

  await evalJs(`document.getElementById('stop').click()`);
  await sleep(2600);
  if (await evalJs("hasSound() || !!document.querySelector('.rung')")) failures.push("strikes continued after stop");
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

  // Behind another tab on a computer, the concert plays on.
  const turn = hidden => evalJs(`(() => {
    Object.defineProperty(document, "hidden", { configurable: true, get: () => ${hidden} });
    Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "${hidden ? "hidden" : "visible"}" });
    document.dispatchEvent(new Event("visibilitychange"));
  })()`);
  const before = await evalJs("songTime()");
  await turn(true);
  await sleep(500);
  if (await evalJs(`paused || ctx.state !== "running" || songTime() < ${before} + 0.3`)) failures.push("the concert stopped behind another tab on a computer");
  await turn(false);

  // On a phone it must hush instead of letting a starved context crackle, and the
  // screen must be asked to stay on, or the phone would lock partway through.
  await cdp.send("Emulation.setDeviceMetricsOverride", { width: 390, height: 664, deviceScaleFactor: 1, mobile: true });
  await cdp.send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
  await waitFor("handheld.matches");
  await evalJs(`(() => {
    window.lamps = 0;
    lamp = null;
    Object.defineProperty(navigator, "wakeLock", { configurable: true, value: { request: async () => {
      lamps++;
      return { released: false, release() { if (!this.released) { this.released = true; lamps--; } } };
    } } });
    $("pause").click(); $("pause").click();
  })()`);
  await waitFor("lamps === 1");
  const held = await evalJs(`(() => {
    window.starts = 0;
    const real = playFrom, before = songTime();
    playFrom = at => { starts++; real(at); };
    Object.defineProperty(document, "hidden", { configurable: true, get: () => true });
    Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "hidden" });
    document.dispatchEvent(new Event("visibilitychange"));
    return { before, paused, voices: voices.size, gain: master.gain.value };
  })()`);
  await sleep(180);
  const hidden = await evalJs(`({ state: ctx.state, gain: master.gain.value, voices: voices.size, time: songTime() })`);
  if (hidden.state !== "suspended") failures.push("the audio was left running in the background: " + hidden.state);
  if (await evalJs("lamps") !== 0) failures.push("the screen is still kept on in the background");
  if (hidden.voices) failures.push("voices still booked while the page is hidden");
  if (hidden.gain > 0.05) failures.push("master did not fade out when hidden: " + hidden.gain);
  await sleep(400);
  const stillHeld = await evalJs("songTime()");
  if (Math.abs(stillHeld - held.before) > 0.15) failures.push("concert kept advancing while hidden");
  await turn(false);
  await waitFor(`ctx.state === "running" && songTime() > ${held.before + 0.25} && hasSound()`);
  const back = await evalJs(`({ time: songTime(), gain: master.gain.value, paused })`);
  if (back.paused) failures.push("concert stayed paused after returning to the tab");
  if (back.time + 0.05 < held.before) failures.push("returning to the tab jumped the concert backwards");
  if (Math.abs(back.gain - 0.9) > 0.05) failures.push("the choir came back at the wrong volume: " + back.gain);

  // A phone that is slow to wake its audio, and a listener who presses Resume first:
  // the choir must start once, not twice on top of itself.
  await turn(true);
  await waitFor('ctx.state === "suspended"');
  await evalJs(`(() => { starts = 0; const real = ctx.resume; ctx.resume = () => new Promise(done => setTimeout(() => done(real.call(ctx)), 300)); })()`);
  await turn(false);
  if (await evalJs("$('pause').textContent") !== "Resume") failures.push("the button should offer Resume until the audio wakes");
  await evalJs("$('pause').click()");
  await waitFor('ctx.state === "running" && hasSound()');
  await sleep(400);
  const starts = await evalJs("starts");
  if (starts !== 1) failures.push("the choir started " + starts + " times after one return");
  await evalJs("delete ctx.resume");
  await cdp.send("Emulation.setTouchEmulationEnabled", { enabled: false });
  await cdp.send("Emulation.clearDeviceMetricsOverride");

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
