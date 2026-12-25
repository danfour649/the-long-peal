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
  await cdp.send("Page.navigate", { url: `http://127.0.0.1:${server.address().port}/` });
  const evalJs = async expression => {
    const r = await cdp.send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.text + " " + (r.exceptionDetails.exception?.description || ""));
    return r.result.value;
  };

  const waitFor = async expression => {
    for (let i = 0; i < 150; i++) {
      if (await evalJs(expression)) return;
      await sleep(100);
    }
    throw new Error("Timed out waiting for " + expression);
  };

  await waitFor(`document.getElementById('nowline')?.textContent.includes('tuned and waiting')`);
  if (await evalJs("document.querySelectorAll('#bells .bell').length") !== 37) failures.push("expected 37 bells");
  if (await evalJs("document.querySelectorAll('#cards .card').length") !== 10) failures.push("expected 10 cards");

  const scoreErrors = await evalJs(`SONGS.flatMap((song, i) => {
    const { notes } = buildQueue(i);
    const melody = notes.filter(ev => !ev.chord);
    const expected = song.phrases.flatMap(p => p.notes.map(([note]) => note));
    const errors = [];
    if (melody.map(ev => ev.note).join() !== expected.join()) errors.push(song.title + ": melody changed");
    if (!notes.some(ev => ev.chord)) errors.push(song.title + ": missing accompaniment");
    if (notes.some(ev => !bellEls[ev.note])) errors.push(song.title + ": unknown bell");
    for (const pad of notes.filter(ev => ev.chord)) {
      if (melody.some(m => m.note === pad.note && m.at <= pad.at && pad.at < m.at + m.duration)) {
        errors.push(song.title + ": chord interrupts " + pad.note + " at " + pad.at);
      }
    }
    return errors;
  })`);
  failures.push(...scoreErrors);

  await evalJs(`document.getElementById('concert').click()`);
  await sleep(1800);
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

  await evalJs(`document.getElementById('pause').click()`);
  await sleep(300);
  const paused = await evalJs(`document.getElementById('pause').textContent`);
  if (paused !== "Resume") failures.push("pause did not switch to Resume");
  await evalJs(`document.getElementById('pause').click()`);
  await sleep(400);
  const resumed = await evalJs(`({ pause: document.getElementById('pause').textContent, now: document.getElementById('nowline').textContent })`);
  if (resumed.pause !== "Pause") failures.push("resume did not restore Pause");

  await evalJs(`document.getElementById('stop').click()`);
  await sleep(200);
  const stopped = await evalJs(`({
    now: document.getElementById('nowline').textContent,
    concertHidden: document.getElementById('concert').hidden,
    lyric: document.getElementById('lyric').textContent
  })`);
  if (stopped.concertHidden) failures.push("concert button stayed hidden after stop");
  if (!stopped.now.startsWith("Stopped")) failures.push("stop message missing: " + stopped.now);

  await evalJs(`document.querySelector('#card7 button').click()`);
  await sleep(1200);
  const silent = await evalJs(`({ now: document.getElementById('nowline').textContent, lyric: document.getElementById('lyric').textContent, song: document.getElementById('songtitle').textContent })`);
  if (!silent.song.includes("Silent Night")) failures.push("Silent Night did not start: " + silent.song);
  if (!silent.lyric.toLowerCase().includes("silent night")) failures.push("Silent Night lyric missing: " + silent.lyric);

  await evalJs(`document.querySelector('#bells .bell').click()`);
  await sleep(200);

  const exceptions = cdp.events.filter(e => e.method === "Runtime.exceptionThrown").map(e => e.params.exceptionDetails?.text || e.params.exceptionDetails?.exception?.description);
  if (exceptions.length) failures.push("page exceptions: " + exceptions.join(" | "));

  const report = { ok: failures.length === 0, failures, playing, paused, resumed, stopped, silent, exceptions };
  console.log(JSON.stringify(report, null, 2));
  process.exitCode = report.ok ? 0 : 1;
} finally {
  server.close();
  if (chrome.pid && chrome.exitCode === null && chrome.signalCode === null) {
    const exited = once(chrome, "exit");
    chrome.kill("SIGTERM");
    await exited;
  }
  fs.rmSync(profile, { recursive: true, force: true, maxRetries: 3 });
}
