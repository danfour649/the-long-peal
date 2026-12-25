/* Load the concert page in Chrome, wait for the foundry, play a carol, and report UI/audio state. */
import { spawn } from "child_process";
import fs from "fs";
import http from "http";

const PORT = 9333;
const PAGE = "http://127.0.0.1:8765/index.html";
const chrome = spawn("google-chrome", [
  "--headless=new", "--disable-gpu", "--no-sandbox", "--autoplay-policy=no-user-gesture-required",
  `--remote-debugging-port=${PORT}`, "--user-data-dir=/tmp/chrome-handbell-cdp",
  "about:blank"
], { stdio: ["ignore", "pipe", "pipe"] });

const sleep = ms => new Promise(r => setTimeout(r, ms));

function getJson(url) {
  return new Promise((resolve, reject) => {
    http.get(url, res => {
      let d = "";
      res.on("data", c => d += c);
      res.on("end", () => { try { resolve(JSON.parse(d)); } catch (e) { reject(e); } });
    }).on("error", reject);
  });
}

async function waitForDebugger() {
  for (let i = 0; i < 40; i++) {
    try { return await getJson(`http://127.0.0.1:${PORT}/json/version`); }
    catch { await sleep(150); }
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
  await waitForDebugger();
  const targets = await getJson(`http://127.0.0.1:${PORT}/json/list`);
  const page = targets.find(t => t.type === "page") || targets[0];
  const cdp = await connect(page.webSocketDebuggerUrl);
  await cdp.send("Runtime.enable");
  await cdp.send("Page.enable");
  await cdp.send("Page.navigate", { url: PAGE });
  await sleep(500);
  const evalJs = async expression => {
    const r = await cdp.send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.text + " " + (r.exceptionDetails.exception?.description || ""));
    return r.result.value;
  };

  let ready = false;
  for (let i = 0; i < 40; i++) {
    const state = await evalJs(`({
      now: document.getElementById('nowline').textContent,
      bells: document.querySelectorAll('#bells .bell').length,
      cards: document.querySelectorAll('#cards .card').length,
      title: document.title
    })`);
    if (state.bells !== 37) failures.push("expected 37 bells, got " + state.bells);
    if (state.cards !== 10) failures.push("expected 10 cards, got " + state.cards);
    if (state.now.includes("tuned and waiting")) { ready = true; break; }
    await sleep(250);
  }
  if (!ready) failures.push("foundry never reached tuned state");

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
  fs.writeFileSync("/tmp/browser-check.json", JSON.stringify(report, null, 2));
  process.exit(report.ok ? 0 : 1);
} catch (err) {
  console.error(err);
  process.exit(1);
} finally {
  chrome.kill("SIGTERM");
}
