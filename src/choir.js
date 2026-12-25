/* The photographed Christmas choir, with a live rank of all 37 bells.
   The plate already shows twelve ringers and the parlour table; the live
   brass rank sits on the tartan apron so the nativity, shortbread and cider
   stay visible. Each pitch is drawn from the sprite, sized to that pitch. */
const Choir = (() => {
  const LOW = 48, HIGH = 84, COUNT = HIGH - LOW + 1;
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const clock = () => performance.now() / 1000;
  const sprite = new Image();
  sprite.src = "art/handbell.webp";

  // Twelve stations, bass to treble, matching the photographed choir.
  const RINGERS = [
    { from: 48, to: 50 }, { from: 51, to: 53 }, { from: 54, to: 56 }, { from: 57, to: 59 },
    { from: 60, to: 62 }, { from: 63, to: 65 }, { from: 66, to: 68 }, { from: 69, to: 71 },
    { from: 72, to: 74 }, { from: 75, to: 77 }, { from: 78, to: 80 }, { from: 81, to: 84 }
  ];
  const ownerOf = midi => RINGERS.findIndex(r => midi >= r.from && midi <= r.to);
  const bells = Array.from({ length: COUNT }, (_, i) => ({
    midi: LOW + i, struck: -10, due: -10, power: 0, rise: 0, labelUntil: 0
  }));
  const ringers = RINGERS.map((spec, i) => ({ spec, i, next: spec.from }));

  // Lights on the photographed tree, low notes at the branches and high notes under the star.
  const WIDE = {
    w: 1280, h: 720,
    lights: [[684, 302], [596, 295], [590, 287], [682, 279], [588, 258], [715, 250], [703, 247], [666, 240], [731, 239], [628, 237], [562, 231], [638, 228], [537, 225], [731, 221], [571, 217], [535, 216], [707, 213], [642, 204], [715, 201], [553, 194], [693, 189], [681, 183], [562, 174], [628, 171], [603, 158], [568, 150], [575, 137], [617, 133], [579, 128], [597, 118], [646, 110], [619, 103], [603, 90], [635, 80], [630, 71], [630, 41], [637, 23]]
  };
  const UPRIGHT = {
    w: 900, h: 1280,
    lights: [[529, 544], [371, 531], [360, 517], [526, 502], [356, 464], [585, 450], [563, 445], [497, 432], [614, 430], [428, 427], [310, 416], [446, 410], [265, 405], [614, 398], [326, 391], [261, 389], [571, 383], [454, 367], [585, 362], [293, 349], [545, 340], [524, 329], [310, 313], [428, 308], [383, 284], [320, 270], [333, 247], [409, 239], [340, 230], [373, 212], [461, 198], [412, 185], [383, 162], [441, 144], [432, 128], [432, 74], [445, 41]]
  };

  let canvas, ctx, svg, bulbs, visible = true, frame, width, height, portrait;
  const set = (node, attrs) => { for (const key in attrs) node.setAttribute(key, attrs[key]); };
  const wake = () => { if (visible && !frame) frame = requestAnimationFrame(draw); };
  const sizeOf = midi => Math.pow(0.38, (midi - LOW) / (COUNT - 1));

  function glow(x, y, rx, ry, color, alpha) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(Math.max(1, rx), Math.max(1, ry));
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, color);
    g.addColorStop(1, "transparent");
    ctx.fillStyle = g;
    ctx.globalAlpha = alpha;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }

  // The tartan apron under the photographed table, as fractions of the scene.
  function tableBand() {
    if (!portrait) return { left: 0.035, right: 0.965, felt: 0.60, lip: 0.838, rack: 0.862, mouth: 0.958, rail: 0.978 };
    const rowTop = 774 / 1280, rowH = 506 / 1280;
    return {
      left: 0.045, right: 0.955,
      felt: rowTop + rowH * 0.52,
      lip: rowTop + rowH * 0.838,
      rack: rowTop + rowH * 0.862,
      mouth: rowTop + rowH * 0.958,
      rail: rowTop + rowH * 0.985
    };
  }

  function layout() {
    width = svg.clientWidth;
    height = svg.clientHeight;
    if (!width || !height) return;
    portrait = width / height <= 1.38;
    svg.parentNode.classList.toggle("upright", portrait);
    const ratio = Math.min(devicePixelRatio || 1, 1.75, 2400 / width);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    set(svg, { viewBox: "0 0 " + width + " " + height });

    const band = tableBand();
    const room = portrait ? UPRIGHT : WIDE;
    const left = width * band.left, right = width * band.right;
    const mouth = height * band.mouth;
    const bass = height * (portrait ? 0.056 : 0.126);
    bells.forEach((b, i) => {
      b.x = left + (right - left) * (i + 0.5) / COUNT;
      b.y = mouth;
      b.size = Math.max(portrait ? 12 : 16, bass * sizeOf(b.midi));
      const hitW = Math.max(12, (right - left) / COUNT * 0.96);
      const hitH = Math.max(28, b.size * 1.2);
      set(b.hit, {
        transform: "translate(" + b.x + " " + b.y + ")",
        d: `M${-hitW / 2} 4 V${-hitH} H${hitW / 2} V4 Z`
      });
      set(b.label, { x: b.x, y: b.y - b.size - 8 });
      set(bulbs[i].g, { transform: "translate(" + room.lights[i][0] * width / room.w + " " + room.lights[i][1] * height / room.h + ")" });
    });

    ringers.forEach((r, i) => {
      const slot = (right - left) / 12;
      r.x = left + slot * (i + 0.5);
      const w = Math.max(46, slot * 0.94);
      const top = portrait ? height * (774 / 1280 + 506 / 1280 * 0.30) : height * 0.36;
      set(r.hit, {
        transform: "translate(" + r.x + " " + (height * band.felt) + ")",
        d: `M${-w / 2} 0 V${top - height * band.felt} H${w / 2} V0 Z`
      });
    });

    if (frame) cancelAnimationFrame(frame);
    draw(performance.now());
  }

  function paintBell(b, t) {
    if (!sprite.naturalWidth) return;
    const age = Math.max(0, t - b.struck);
    const strength = b.power * Math.exp(-age * 3);
    const prep = b.due > t ? Math.max(0, 1 - (b.due - t) / 0.11) : 0;
    const swing = age < 1.1 ? Math.sin(age * 13) * Math.exp(-3.6 * age) : 0;
    const angle = still.matches ? 0 : Math.max(-16, 52 * b.power * swing - 7 * prep);
    const target = Math.max(prep * 0.18, strength * (0.16 + 0.42 * Math.sin(Math.min(1, age * 4) * Math.PI)));
    const dt = Math.max(0, t - (b.time ?? t));
    b.time = t;
    b.rise += (target - b.rise) * (1 - Math.exp(-dt * 34));
    const rise = still.matches || (age >= 1.5 && !prep) ? 0 : b.rise;
    const h = b.size, w = h * sprite.naturalWidth / sprite.naturalHeight;
    const x = b.x, y = b.y - h * rise;
    glow(x, b.y + 1, w * 0.55, h * 0.08, "#050302", 0.55 * (1 - rise));
    if (strength > 0.02) {
      ctx.globalCompositeOperation = "lighter";
      glow(x, y - h * 0.45, w * 0.9, h * 0.55, "#ffbf55", strength * 0.55);
      ctx.globalCompositeOperation = "source-over";
    }
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle * Math.PI / 180);
    ctx.drawImage(sprite, -w / 2, -h, w, h);
    ctx.restore();
    b.label.style.opacity = Math.max(0, Math.min(1, (b.labelUntil - t) * 5));
    b.g.classList.toggle("rung", age < 0.6);
    const lamp = bulbs[b.midi - LOW];
    const lit = age < 0.9 ? Math.max(0, 1 - age / 0.9) : 0;
    set(lamp.halo, { r: 2.2 + lit * 4.5, opacity: 0.25 + lit * 0.75 });
    lamp.g.classList.toggle("on", lit > 0.05);
  }

  function draw(ms) {
    frame = 0;
    if (!visible) return;
    const t = ms / 1000;
    const band = tableBand();
    ctx.clearRect(0, 0, width, height);
    // A wooden rack on the tartan apron, below the tabletop and its centrepiece.
    const x = width * band.left, w = width * (band.right - band.left);
    const y = height * band.rack, h = height * (band.rail - band.rack);
    ctx.fillStyle = "rgba(28, 16, 10, 0.42)";
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = "rgba(74, 46, 28, 0.7)";
    ctx.fillRect(x, y, w, Math.max(2, h * 0.12));
    ctx.fillStyle = "rgba(16, 10, 6, 0.55)";
    ctx.fillRect(x, y + h - Math.max(2, h * 0.1), w, Math.max(2, h * 0.1));
    bells.forEach(b => paintBell(b, t));
    ringers.forEach(r => {
      const on = bells.some(b => ownerOf(b.midi) === r.i && (t - b.struck < 0.6 || b.due > t));
      r.g.classList.toggle("rung", on);
    });
    const active = bells.some(b => t - b.struck < 1.6 || b.due > t || b.labelUntil > t);
    if (active) wake();
  }

  return {
    mount(host, tap) {
      canvas = host.querySelector("canvas");
      ctx = canvas.getContext("2d");
      svg = host.querySelector("svg");
      svg.innerHTML = `<g class="tree"></g>
        ${RINGERS.map(() => `<g class="ringer" role="button" tabindex="0"><path class="hit" fill="transparent"/></g>`).join("")}
        ${bells.map(() => `<g class="handbell"><path class="hit" fill="transparent"/><text opacity="0" text-anchor="middle"></text></g>`).join("")}
        <g class="rank">${bells.map(() => `<g class="bulb"><circle class="halo" r="2.2" opacity=".25" fill="#f0d48a"/></g>`).join("")}</g>`;
      bulbs = Array.from(svg.querySelectorAll(".bulb"), g => ({ g, halo: g.firstElementChild }));
      svg.querySelectorAll(".ringer").forEach((g, i) => {
        const r = ringers[i];
        Object.assign(r, { g, hit: g.firstElementChild });
        set(g, { "aria-label": "Ringer " + (i + 1) + ", bells " + Arranger.name(r.spec.from) + " to " + Arranger.name(r.spec.to) });
        const play = () => {
          tap(r.next);
          r.next = r.next === r.spec.to ? r.spec.from : r.next + 1;
        };
        g.addEventListener("click", play);
        g.addEventListener("keydown", e => {
          if (e.key !== "Enter" && e.key !== " ") return;
          e.preventDefault();
          if (!e.repeat) play();
        });
      });
      svg.querySelectorAll(".handbell").forEach((g, i) => {
        const b = bells[i];
        Object.assign(b, { g, hit: g.firstElementChild, label: g.lastElementChild });
        set(g, { "aria-label": "Ring the " + Arranger.name(b.midi) + " handbell", role: "button" });
        g.addEventListener("click", e => { e.stopPropagation(); tap(b.midi); });
      });
      sprite.onload = wake;
      new ResizeObserver(layout).observe(host);
      new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; wake(); }).observe(host);
      layout();
    },
    lift(midi, lead) { bells[midi - LOW].due = clock() + lead; wake(); },
    ring(midi, velocity = 0.8) {
      const b = bells[midi - LOW];
      b.struck = clock();
      b.due = -10;
      b.power = Math.min(1, 0.53 + velocity * 0.52);
      wake();
    },
    say(midi) {
      const b = bells[midi - LOW];
      b.label.textContent = Arranger.name(midi);
      b.labelUntil = clock() + 1;
      wake();
    },
    hush() {
      bells.forEach(b => {
        b.struck = b.due = -10;
        b.rise = b.labelUntil = 0;
        b.g.classList.remove("rung");
      });
      ringers.forEach(r => r.g.classList.remove("rung"));
      bulbs.forEach(b => { set(b.halo, { opacity: 0.25, r: 2.2 }); b.g.classList.remove("on"); });
      wake();
    }
  };
})();
