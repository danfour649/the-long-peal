/* ================= The parlour =================
   An old-school Christmas tree and a handful of ringers replace the bell chart.
   Each ringer covers a stretch of the 37 bells; a strike lifts that ringer's arm,
   and a tap on a ringer sounds one of the bells in their care. */
const Choir = (() => {
  const LOW = 48, HIGH = 84;
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const LOOK = [
    { name: "Nell",  from: 48, to: 52, skin: "#e8b894", hair: "#3a2416", sweater: "#8f1d2c", skirt: "#1f4a34", scarf: "#d4a017" },
    { name: "Tom",   from: 53, to: 57, skin: "#c68654", hair: "#1c120c", sweater: "#1f5a3a", skirt: "#3d2a1c", scarf: "#c92b3b" },
    { name: "Bess",  from: 58, to: 63, skin: "#f0c7a0", hair: "#6b3a1f", sweater: "#b42332", skirt: "#244e38", scarf: "#f0d48a" },
    { name: "Will",  from: 64, to: 68, skin: "#8d5a3a", hair: "#24160f", sweater: "#245c3c", skirt: "#2c2118", scarf: "#e8c15a" },
    { name: "Ada",   from: 69, to: 73, skin: "#f3d0b0", hair: "#c4a15a", sweater: "#9e2433", skirt: "#1d4632", scarf: "#f6e2b0" },
    { name: "Hugh",  from: 74, to: 78, skin: "#d9a06e", hair: "#4a2c18", sweater: "#1c5134", skirt: "#3a281c", scarf: "#d4454f" },
    { name: "Peg",   from: 79, to: 84, skin: "#efc4a2", hair: "#2a1810", sweater: "#a51f2e", skirt: "#21523a", scarf: "#e6c36a" }
  ];
  const WIDE = [
    { x: 78, y: 292, s: 1.12 }, { x: 148, y: 304, s: 1.04 }, { x: 222, y: 286, s: 1.16 },
    { x: 360, y: 300, s: 1.08 }, { x: 434, y: 286, s: 1.16 }, { x: 508, y: 304, s: 1.04 }, { x: 578, y: 292, s: 1.12 }
  ];
  const TALL = [
    { x: 62, y: 368, s: 1.18 }, { x: 148, y: 382, s: 1.1 }, { x: 236, y: 368, s: 1.18 }, { x: 322, y: 382, s: 1.1 },
    { x: 108, y: 468, s: 1.22 }, { x: 210, y: 478, s: 1.16 }, { x: 312, y: 468, s: 1.22 }
  ];
  const layoutOf = host => (host.clientWidth || innerWidth) < 800;
  const place = (i, tall) => ({ ...LOOK[i], ...(tall ? TALL : WIDE)[i] });

  const RINGER = LOOK;
  const midiOf = name => {
    const m = /^([A-G]#?)(\d)$/.exec(name);
    const names = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
    return (parseInt(m[2], 10) + 1) * 12 + names.indexOf(m[1]);
  };
  const ringerOf = midi => RINGER.findIndex(r => midi >= r.from && midi <= r.to);

  let root, svg, ringers = [], lights = [], lastTap = {}, frame = 0, born = 0, pulses = [];

  const svgEl = (name, attrs = {}, kids = []) => {
    const el = document.createElementNS("http://www.w3.org/2000/svg", name);
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
    for (const kid of kids) el.appendChild(kid);
    return el;
  };

  function tartanPattern() {
    const p = svgEl("pattern", { id: "tartan", width: 28, height: 28, patternUnits: "userSpaceOnUse" });
    p.append(
      svgEl("rect", { width: 28, height: 28, fill: "#1d4a32" }),
      svgEl("rect", { x: 0, y: 0, width: 28, height: 5, fill: "#8f1d2c" }),
      svgEl("rect", { x: 0, y: 14, width: 28, height: 3, fill: "#8f1d2c" }),
      svgEl("rect", { x: 0, y: 0, width: 5, height: 28, fill: "#8f1d2c" }),
      svgEl("rect", { x: 14, y: 0, width: 3, height: 28, fill: "#8f1d2c" }),
      svgEl("rect", { x: 8, y: 0, width: 1.4, height: 28, fill: "#d4a017" }),
      svgEl("rect", { x: 0, y: 8, width: 28, height: 1.4, fill: "#d4a017" }),
      svgEl("rect", { x: 22, y: 0, width: 1, height: 28, fill: "#f3e2b8", opacity: ".55" }),
      svgEl("rect", { x: 0, y: 22, width: 28, height: 1, fill: "#f3e2b8", opacity: ".55" })
    );
    return p;
  }

  function drawTree(tall) {
    const g = svgEl("g", { class: "tree", transform: tall ? "translate(210 86) scale(1.08)" : "translate(360 78)" });
    g.append(
      svgEl("ellipse", { cx: 0, cy: 248, rx: 78, ry: 12, fill: "#000", opacity: ".18" }),
      svgEl("rect", { x: -10, y: 214, width: 20, height: 38, rx: 3, fill: "#6a4324" }),
      svgEl("polygon", { points: "0,18 -78,118 78,118", fill: "#1a5a34" }),
      svgEl("polygon", { points: "0,52 -98,168 98,168", fill: "#164e2d" }),
      svgEl("polygon", { points: "0,92 -118,228 118,228", fill: "#123f26" }),
      svgEl("polygon", { points: "0,18 -78,118 78,118", fill: "url(#tartan)", opacity: ".18" }),
      svgEl("path", { d: "M-62 108c18 10 40 12 62 4 22 8 46 6 64-4", fill: "none", stroke: "#d4a017", "stroke-width": "2.2", opacity: ".85" }),
      svgEl("path", { d: "M-82 156c24 12 52 14 82 4 30 10 60 8 84-4", fill: "none", stroke: "#c92b3b", "stroke-width": "2.4", opacity: ".8" }),
      svgEl("path", { d: "M-100 206c28 12 62 14 100 4 38 10 74 8 102-4", fill: "none", stroke: "#d4a017", "stroke-width": "2.4", opacity: ".85" })
    );
    const ornaments = [
      [-28, 78, "#c92b3b"], [22, 86, "#f0d48a"], [-48, 128, "#f0d48a"], [8, 122, "#c92b3b"], [46, 136, "#7eb6d9"],
      [-70, 176, "#c92b3b"], [-18, 168, "#f0d48a"], [36, 174, "#c92b3b"], [78, 188, "#f0d48a"],
      [-88, 214, "#f0d48a"], [-40, 220, "#7eb6d9"], [12, 216, "#c92b3b"], [58, 222, "#f0d48a"], [92, 210, "#c92b3b"]
    ];
    for (const [x, y, fill] of ornaments) {
      g.append(
        svgEl("circle", { cx: x, cy: y, r: 6.2, fill }),
        svgEl("circle", { cx: x - 1.6, cy: y - 1.8, r: 1.8, fill: "#fff", opacity: ".45" })
      );
    }
    const lamp = [];
    for (let i = 0; i < 22; i++) {
      const t = i / 21, y = 40 + t * 180, w = 18 + t * 92;
      const x = Math.sin(i * 1.7) * w * 0.72;
      const bulb = svgEl("circle", { class: "lamp", cx: x, cy: y, r: 3.4, fill: i % 3 ? "#ffe08a" : "#ffd0d4" });
      lights.push(bulb);
      lamp.push(bulb);
    }
    g.append(...lamp);
    g.append(
      svgEl("polygon", { class: "star", points: "0,-8 4.2,2.4 15,2.6 6.4,9.2 9.4,20 0,13.6 -9.4,20 -6.4,9.2 -15,2.6 -4.2,2.4", fill: "#ffe08a", stroke: "#d4a017", "stroke-width": "1" }),
      svgEl("circle", { cx: 0, cy: 8, r: 16, fill: "#ffe08a", opacity: ".18" })
    );
    const gifts = svgEl("g", { transform: "translate(0 246)" });
    gifts.append(
      svgEl("rect", { x: -108, y: 2, width: 28, height: 20, rx: 2, fill: "#8f1d2c" }),
      svgEl("rect", { x: -97, y: 2, width: 6, height: 20, fill: "#d4a017" }),
      svgEl("rect", { x: -76, y: 8, width: 24, height: 16, rx: 2, fill: "#1f5a3a" }),
      svgEl("rect", { x: -67, y: 8, width: 5, height: 16, fill: "#f0d48a" }),
      svgEl("rect", { x: 72, y: 4, width: 32, height: 20, rx: 2, fill: "#b42332" }),
      svgEl("rect", { x: 85, y: 4, width: 6, height: 20, fill: "#d4a017" })
    );
    g.append(gifts);
    return g;
  }

  function drawRinger(spec, i) {
    const g = svgEl("g", {
      class: "ringer",
      transform: `translate(${spec.x} ${spec.y}) scale(${spec.s})`,
      tabindex: "0",
      role: "button",
      "aria-label": `${spec.name} the ringer. Tap to ring a ${Arranger.name(spec.from)} to ${Arranger.name(spec.to)} handbell.`
    });
    const body = svgEl("g", { class: "figure" });
    body.append(
      svgEl("rect", { class: "hit", x: -28, y: -22, width: 62, height: 108, fill: "transparent" }),
      svgEl("ellipse", { cx: 0, cy: 78, rx: 22, ry: 6, fill: "#000", opacity: ".16" }),
      svgEl("path", { d: "M-11 58h8v18h-8zm14 0h8v18h-8z", fill: "#3a2a1c" }),
      svgEl("path", { d: "M-17 36c1 16 5 26 17 30 12-4 16-14 17-30z", fill: spec.skirt }),
      svgEl("path", { d: "M-16 16c2-10 9-16 16-16s14 6 16 16l-3 22h-26z", fill: spec.sweater }),
      svgEl("path", { d: "M-9 15h18v7c-5 3-13 3-18 0z", fill: spec.scarf }),
      svgEl("circle", { cx: 0, cy: -4, r: 12.5, fill: spec.skin }),
      svgEl("path", { d: "M-12.5 -6c2-11 23-13 25-1 0-10-8-15-12.5-15s-12.5 5-12.5 16z", fill: spec.hair }),
      svgEl("circle", { cx: -4.5, cy: -2, r: 1.3, fill: "#2a1a12" }),
      svgEl("circle", { cx: 4.5, cy: -2, r: 1.3, fill: "#2a1a12" }),
      svgEl("path", { d: "M-3.5 4c2 2 5 2 7 0", fill: "none", stroke: "#a15a48", "stroke-width": "1.1", "stroke-linecap": "round" })
    );
    const arm = svgEl("g", { class: "arm", transform: "translate(12 22)" });
    arm.append(
      svgEl("path", { d: "M0 0c10 2 16 10 18 20", fill: "none", stroke: spec.sweater, "stroke-width": "7", "stroke-linecap": "round" }),
      svgEl("circle", { cx: 19, cy: 22, r: 4.2, fill: spec.skin })
    );
    const bell = svgEl("g", { class: "handbell", transform: "translate(19 24)" });
    bell.append(
      svgEl("rect", { x: -2.2, y: -8, width: 4.4, height: 5, rx: 1, fill: "#6a4324" }),
      svgEl("path", { d: "M-3.2 -3h6.4c3.2.4 5 3.2 5.4 7 .4 4.4 1.4 6.6 4 8.6v2.2H-12.6v-2.2c2.6-2 3.6-4.2 4-8.6.4-3.8 2.2-6.6 5.4-7z", fill: "#f0c14a" }),
      svgEl("rect", { x: -12.6, y: 12.4, width: 25.2, height: 2.4, fill: "#c8902e" }),
      svgEl("circle", { cx: 0, cy: 17.4, r: 2.1, fill: "#6d1522" })
    );
    arm.append(bell);
    const other = svgEl("path", { d: "M-12 22c-8 4-12 12-12 20", fill: "none", stroke: spec.sweater, "stroke-width": "7", "stroke-linecap": "round" });
    g.append(body, other, arm);
    g.addEventListener("click", () => tapRinger(i));
    g.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); tapRinger(i); } });
    ringers[i] = { spec, g, arm, bell, until: 0, midi: spec.from };
    return g;
  }

  function tapRinger(i) {
    const spec = RINGER[i];
    const midi = lastTap[i] == null ? spec.from + ((spec.to - spec.from) >> 1) : spec.from + ((lastTap[i] + 1 - spec.from) % (spec.to - spec.from + 1));
    lastTap[i] = midi;
    const name = Arranger.name(midi);
    if (typeof window.ringTappedBell === "function") window.ringTappedBell(name);
  }

  function mount(host) {
    root = host;
    lights = [];
    ringers = [];
    pulses = [];
    const tall = layoutOf(host);
    const W = tall ? 420 : 720, H = tall ? 560 : 420;
    svg = svgEl("svg", { id: "parlour", viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: "xMidYMid meet", role: "img", "aria-label": "A Christmas tree and a choir of handbell ringers" });
    const defs = svgEl("defs");
    defs.append(
      tartanPattern(),
      svgEl("linearGradient", { id: "wall", x1: "0", y1: "0", x2: "0", y2: "1" }, [
        svgEl("stop", { offset: "0", "stop-color": "#f4e6c8" }),
        svgEl("stop", { offset: "1", "stop-color": "#e7d3ae" })
      ]),
      svgEl("linearGradient", { id: "floor", x1: "0", y1: "0", x2: "0", y2: "1" }, [
        svgEl("stop", { offset: "0", "stop-color": "#8a5a32" }),
        svgEl("stop", { offset: "1", "stop-color": "#5c3a20" })
      ]),
      svgEl("radialGradient", { id: "glow", cx: "50%", cy: "40%", r: "60%" }, [
        svgEl("stop", { offset: "0", "stop-color": "#ffe9a8", "stop-opacity": ".55" }),
        svgEl("stop", { offset: "1", "stop-color": "#ffe9a8", "stop-opacity": "0" })
      ])
    );
    svg.append(defs);
    svg.append(
      svgEl("rect", { width: W, height: H, fill: "url(#wall)" }),
      svgEl("rect", { width: W, height: 28, fill: "url(#tartan)" }),
      svgEl("rect", { y: 28, width: W, height: 6, fill: "#d4a017" }),
      svgEl("rect", { y: tall ? 430 : 318, width: W, height: tall ? 130 : 102, fill: "url(#floor)" }),
      svgEl("rect", { y: tall ? 430 : 318, width: W, height: 8, fill: "#3f2716", opacity: ".35" }),
      svgEl("ellipse", { cx: W / 2, cy: tall ? 250 : 210, rx: tall ? 150 : 210, ry: tall ? 170 : 150, fill: "url(#glow)" })
    );
    // A night window with falling snow, left of the tree.
    const win = svgEl("g", { transform: tall ? "translate(22 52)" : "translate(36 52)" });
    win.append(
      svgEl("rect", { width: 92, height: 118, rx: 4, fill: "#1a2744", stroke: "#6a4324", "stroke-width": 6 }),
      svgEl("line", { x1: 46, y1: 0, x2: 46, y2: 118, stroke: "#6a4324", "stroke-width": 4 }),
      svgEl("line", { x1: 0, y1: 59, x2: 92, y2: 59, stroke: "#6a4324", "stroke-width": 4 }),
      svgEl("circle", { class: "flake", cx: 18, cy: 22, r: 1.6, fill: "#fff" }),
      svgEl("circle", { class: "flake", cx: 62, cy: 40, r: 1.3, fill: "#fff" }),
      svgEl("circle", { class: "flake", cx: 30, cy: 78, r: 1.5, fill: "#fff" }),
      svgEl("circle", { class: "flake", cx: 74, cy: 90, r: 1.2, fill: "#fff" })
    );
    svg.append(win);
    // Stockings on the right.
    const hearth = svgEl("g", { transform: tall ? "translate(340 58)" : "translate(628 58)" });
    hearth.append(
      svgEl("rect", { x: 0, y: 0, width: 58, height: 10, rx: 2, fill: "#6a4324" }),
      svgEl("path", { d: "M8 10h16v28c0 10-16 10-16 0z", fill: "#8f1d2c" }),
      svgEl("path", { d: "M32 10h16v28c0 10-16 10-16 0z", fill: "#1f5a3a" }),
      svgEl("rect", { x: 8, y: 10, width: 16, height: 6, fill: "#f3e2b8" }),
      svgEl("rect", { x: 32, y: 10, width: 16, height: 6, fill: "#f3e2b8" })
    );
    svg.append(hearth, drawTree(tall));
    LOOK.forEach((_, i) => svg.append(drawRinger(place(i, tall), i)));
    host.replaceChildren(svg);
    born = performance.now();
    if (frame) cancelAnimationFrame(frame);
    if (!still.matches) frame = requestAnimationFrame(tick);
    else paint(0);
  }

  function ring(name) {
    const midi = midiOf(name), i = ringerOf(midi);
    if (i < 0) return;
    const who = ringers[i];
    who.midi = midi;
    who.until = performance.now() + 520;
    who.g.classList.add("rung");
    pulses.push({ i, at: performance.now() });
    if (still.matches) {
      who.arm.setAttribute("transform", "translate(12 22) rotate(-28)");
      setTimeout(() => { who.arm.setAttribute("transform", "translate(12 22)"); who.g.classList.remove("rung"); }, 280);
    }
  }

  function hush() {
    pulses = [];
    for (const who of ringers) {
      who.until = 0;
      who.g.classList.remove("rung");
      who.arm.setAttribute("transform", "translate(12 22)");
      who.bell.setAttribute("transform", "translate(19 24)");
    }
  }

  function paint(now) {
    const t = (now - born) / 1000;
    lights.forEach((lamp, i) => {
      const tw = still.matches ? 0.85 : 0.55 + 0.45 * (0.5 + 0.5 * Math.sin(t * 2.2 + i * 0.7));
      lamp.setAttribute("opacity", tw.toFixed(2));
    });
    ringers.forEach((who, i) => {
      const live = now < who.until;
      const u = live ? 1 - (who.until - now) / 520 : 0;
      const swing = live && !still.matches ? Math.sin(u * Math.PI) : 0;
      const idle = still.matches ? 0 : Math.sin(t * 1.4 + i) * 1.4;
      who.arm.setAttribute("transform", `translate(12 22) rotate(${(-32 * swing + idle).toFixed(2)})`);
      who.bell.setAttribute("transform", `translate(19 24) rotate(${(18 * Math.sin(u * Math.PI * 2) * (live ? 1 : 0)).toFixed(2)})`);
      if (!live) who.g.classList.remove("rung");
    });
    svg.querySelectorAll(".flake").forEach((flake, i) => {
      if (still.matches) return;
      const y = 16 + ((t * (10 + i * 3) + i * 18) % 96);
      flake.setAttribute("cy", y.toFixed(1));
    });
  }

  function tick(now) {
    paint(now);
    frame = requestAnimationFrame(tick);
  }

  let hostEl = null, wideNow = null;
  const remount = host => { hostEl = host; wideNow = layoutOf(host); mount(host); };
  addEventListener("resize", () => { if (hostEl && layoutOf(hostEl) !== wideNow) remount(hostEl); });
  return { mount: remount, ring, hush, RINGERS: RINGER, LOW, HIGH };
})();
