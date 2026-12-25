/* The Christmas choir. The room, the ringers and the table are one still
   picture; their twenty-four gloved hands are cut out of it and drawn live, so
   the hands you see are the ones that ring. Each stroke is a ringer's own: a
   small dip, up and out to the listener with a snap of the wrist, and round
   again to rest. A rank of all 37 bells stands along the tartan for tapping.

   Measurements are in the wide picture's own units, 1280 by 720. */
const Choir = (() => {
  const LOW = 48, HIGH = 84, COUNT = HIGH - LOW + 1;
  const LEAD = 0.11;
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const clock = () => performance.now() / 1000;
  const load = src => Object.assign(new Image(), { src });
  const sheet = load("art/hands.webp"), sprite = load("art/handbell.webp");

  // Where each hand is on the sheet (x, y, w, h, at twice size), its top left
  // corner in the picture, and the middle of its fist. Left, right, left, right.
  const HANDS = [
    [2, 2, 116, 206, 38, 312.5, 61.6, 387], [122, 2, 92, 186, 117.5, 325.2, 139.6, 394.9],
    [698, 2, 98, 171, 190, 323, 209.2, 384.6], [800, 2, 76, 165, 246.5, 330.8, 265.1, 391.1],
    [2, 212, 83, 156, 299.5, 333.5, 317.1, 389], [89, 212, 66, 147, 355.5, 343, 371.4, 394.5],
    [598, 212, 71, 133, 405.8, 352.8, 421.6, 398.4], [60, 372, 62, 128, 453, 355.5, 469.8, 399],
    [819, 212, 50, 130, 502.8, 343.5, 513.5, 388], [198, 372, 58, 125, 538, 349, 553.1, 387.5],
    [312, 212, 66, 140, 582.8, 346.8, 597.6, 389.1], [458, 212, 76, 139, 635.5, 355.2, 655.5, 405.1],
    [260, 372, 53, 125, 691, 353.2, 703.3, 398.2], [430, 372, 66, 122, 732.5, 360.2, 750, 404.1],
    [317, 372, 53, 125, 782, 367.2, 794.3, 412.2], [126, 372, 68, 127, 812.7, 371.5, 830.3, 416.8],
    [374, 372, 52, 125, 866.6, 371.4, 879.2, 416.5], [673, 212, 70, 132, 903, 373.5, 921.4, 420.6],
    [2, 372, 54, 130, 965.2, 367.5, 978.2, 414.4], [747, 212, 68, 132, 998.8, 369.2, 1016.6, 417],
    [538, 212, 56, 135, 1053.5, 365.2, 1067, 412.5], [382, 212, 72, 140, 1091.8, 363.8, 1110.7, 414.5],
    [159, 212, 61, 147, 1148.2, 381.8, 1162.7, 423.5], [224, 212, 84, 143, 1189, 384.8, 1211.1, 434.2]
  ];
  // What stands in front of them: the stable's roof and the cider jug.
  const FRONT = [
    [218, 2, 476, 174, 526, 390], [500, 372, 146, 108, 829, 417]
  ];
  const RED = ["#3e0c13", "#1c070a"], GREEN = ["#13291c", "#0a150e"];
  const SLEEVES = [RED, GREEN, RED, GREEN, RED, GREEN, GREEN, RED, GREEN, RED, GREEN, RED];

  // Twelve stations, bass to treble. A ringer has three bells to two hands, so
  // the middle one goes to whichever hand rang longest ago.
  const RINGERS = Array.from({ length: 12 }, (_, i) => ({ from: LOW + 3 * i, to: i === 11 ? HIGH : LOW + 3 * i + 2 }));
  const ownerOf = midi => Math.min(11, Math.floor((midi - LOW) / 3));

  // The two pictures, and where the wide one's people and tree stand in each.
  // On a tall screen the low six come to the front and the high six stand behind.
  const WIDE = { w: 1280, h: 720, crop: 1.1, apron: 604, rows: [[1, 0, 0], [1, 0, 0]], tree: [1, 0, 0], front: FRONT };
  const TALL = { w: 1080, h: 1404, crop: 1.04, apron: 1264, rows: [[1.565, -1.5, 409.5], [1.565, -923.2, 2.5]], tree: [1.06, -136.3, -6], front: [] };
  const LIGHTS = [[684, 302], [596, 295], [561, 294], [590, 287], [682, 279], [588, 258], [666, 240], [593, 240], [562, 231], [731, 221], [571, 217], [724, 213], [707, 213], [642, 204], [697, 202], [715, 201], [553, 194], [590, 192], [693, 189], [681, 183], [562, 174], [628, 171], [571, 164], [603, 158], [568, 150], [689, 137], [575, 137], [617, 133], [579, 128], [597, 118], [646, 110], [619, 103], [603, 90], [635, 80], [630, 71], [630, 41], [637, 23]];

  const bells = Array.from({ length: COUNT }, (_, i) => ({ midi: LOW + i, struck: -10, due: -10, power: 0, labelUntil: 0 }));
  const hands = HANDS.map(([sx, sy, sw, sh, x, y, fx, fy], i) => ({
    i, sx, sy, sw, sh, x, y, fx, fy, out: i % 2 ? 1 : -1, sleeve: SLEEVES[i >> 1],
    struck: -10, due: -10, power: 0, lift: 0, turn: 0
  }));
  const ringers = RINGERS.map((spec, i) => ({ spec, i, next: spec.from, hands: hands.slice(2 * i, 2 * i + 2) }));

  let canvas, ctx, svg, scene, bulbs, plate = WIDE, visible = true, frame, last = 0;
  let hem = 0, width = 0, height = 0, ratio = 1, scale = 1, left = 0, top = 0;
  let rank, fresh = true;
  const cast = document.createElement("canvas");   // the sheet of hands, redrawn once at the size they are shown
  const set = (node, attrs) => { for (const key in attrs) node.setAttribute(key, attrs[key]); };
  const wake = () => { if (visible && !frame) frame = requestAnimationFrame(draw); };
  const naturals = Array.from({ length: COUNT }, (_, i) => LOW + i).filter(m => ![1, 3, 6, 8, 10].includes(m % 12));

  function glow(c, x, y, rx, ry, color, alpha) {
    c.save();
    c.translate(x, y);
    c.scale(Math.max(1, rx), Math.max(1, ry));
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, color);
    g.addColorStop(1, "transparent");
    c.fillStyle = g;
    c.globalAlpha = alpha;
    c.fillRect(-1, -1, 2, 2);
    c.restore();
  }

  /* The picture is never stretched. It fills the frame when the shapes agree,
     loses a little cloth or window when they nearly do, and otherwise fades
     into the page. No ringer is ever cut off at the sides. */
  const fit = p => Math.min(Math.max(width / p.w, height / p.h), width / p.w * 1.02, height / p.h * p.crop);

  function layout() {
    width = svg.clientWidth;
    height = svg.clientHeight;
    if (!width || !height) return;
    plate = fit(TALL) * TALL.rows[0][0] > fit(WIDE) * 1.15 ? TALL : WIDE;
    scale = fit(plate);
    left = (width - plate.w * scale) / 2;
    const spare = height - plate.h * scale;
    top = spare < 0 ? spare * 0.12 : spare / 2;
    scene.classList.toggle("upright", plate === TALL);
    scene.style.setProperty("--size", plate.w * scale + "px " + plate.h * scale + "px");
    scene.style.setProperty("--at", left + "px " + top + "px");
    const melt = (name, gap) => {
      scene.style.setProperty("--" + name, (gap > 1 ? gap : -200) + "px");
      scene.style.setProperty("--" + name + "-melt", Math.min(36, 20 + gap) + "px");
    };
    melt("side", left);
    melt("edge", top);
    ratio = Math.min(devicePixelRatio || 1, 2.5, 2560 / width);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    set(svg, { viewBox: "0 0 " + width + " " + height });

    // The rank: one line where there is room, else laid out like a keyboard.
    const from = Math.max(8, left + plate.w * scale * 0.035), room = width - 2 * from;
    hem = top + plate.apron * scale;
    const floor = Math.min(height - 5, top + (plate.h - 8) * scale), tall = floor - hem;
    const single = room / COUNT >= 17;
    bells.forEach((b, i) => {
      const sharp = !naturals.includes(b.midi), step = room / (single ? COUNT : naturals.length);
      const shrink = Math.pow(0.5, i / (COUNT - 1));
      b.x = from + step * (single ? i + 0.5 : naturals.filter(m => m < b.midi).length + (sharp ? 0 : 0.5));
      b.y = floor - (sharp && !single ? tall * 0.34 : 0);
      b.size = Math.max(13, Math.min(tall * (single ? 0.96 : 0.74), step * (single ? 2.5 : 1.9)) * shrink * (sharp && !single ? 0.8 : 1));
      const w = Math.max(11, step * 0.96) / 2, h = Math.max(20, b.size * 1.1);
      set(b.hit, { transform: "translate(" + b.x + " " + b.y + ")", d: "M" + -w + " 3 V" + -h + " H" + w + " V3 Z" });
    });
    paintRank();

    LIGHTS.forEach(([x, y], i) => {
      const [k, dx, dy] = plate.tree;
      set(bulbs[i].g, { transform: "translate(" + (left + (x * k + dx) * scale) + " " + (top + (y * k + dy) * scale) + ")" });
    });
    hands.forEach(h => {
      const [k, dx, dy] = plate.rows[h.i < 12 ? 0 : 1];
      h.k = k * scale;
      h.dx = left + dx * scale;
      h.dy = top + dy * scale;
      // All the room it needs to swing in, so only that much is repainted.
      const wide = (20 + h.sh * 0.4) * h.k;
      const pixel = v => Math.round(v * ratio) / ratio;
      h.x0 = pixel(h.fx * h.k + h.dx - wide);
      h.x1 = pixel(h.fx * h.k + h.dx + wide);
      h.y0 = pixel((h.y - 62) * h.k + h.dy);
      h.y1 = pixel((h.y + h.sh / 2 + 24) * h.k + h.dy);
    });
    castHands();
    ringers.forEach(r => {
      const [a, b] = r.hands, x = (a.fx + b.fx) / 2 * a.k + a.dx, w = Math.max(48, (b.fx - a.fx) * 1.9 * a.k);
      const high = a.y * a.k + a.dy, foot = Math.max(a.fy, b.fy) * a.k + a.dy + 26 * a.k;
      r.x = x;
      set(r.hit, { d: "M" + (x - w / 2) + " " + foot + " V" + (high - 130 * a.k) + " H" + (x + w / 2) + " V" + foot + " Z" });
      set(r.range, { x, y: foot + 4 });
    });
    fresh = true;
    if (frame) cancelAnimationFrame(frame);
    draw(performance.now());
  }

  const smooth = c => { c.imageSmoothingQuality = "high"; };
  function castHands() {
    if (!sheet.naturalWidth || !width) return;
    const k = hands[0].k * ratio / 2;
    cast.size = k;
    cast.width = Math.ceil(sheet.naturalWidth * k);
    cast.height = Math.ceil(sheet.naturalHeight * k);
    const c = cast.getContext("2d");
    smooth(c);
    c.drawImage(sheet, 0, 0, sheet.naturalWidth * k, sheet.naturalHeight * k);
    fresh = true;
  }
  const stamp = (h, x, y) => {
    const s = cast.size;
    ctx.drawImage(cast, h.sx * s, h.sy * s, h.sw * s, h.sh * s, x, y, h.sw / 2, h.sh / 2);
  };

  // The standing bells never move, so they are painted once.
  function paintRank() {
    rank.width = canvas.width;
    rank.height = canvas.height;
    if (!sprite.naturalWidth) return;
    const c = rank.getContext("2d");
    c.setTransform(ratio, 0, 0, ratio, 0, 0);
    smooth(c);
    [...bells].sort((a, b) => a.y - b.y).forEach(b => {
      const w = b.size * sprite.naturalWidth / sprite.naturalHeight;
      glow(c, b.x, b.y, w * 0.7, b.size * 0.12, "#000", 0.8);
      c.drawImage(sprite, b.x - w / 2, b.y - b.size, w, b.size);
    });
  }

  /* One stroke, u seconds after the clapper: up, and out from the wrist. */
  const swell = (u, peak) => u <= 0 ? 0 : u / peak * Math.exp(1 - u / peak);

  function moveHand(h, t, dt) {
    const u = Math.max(0, t - h.struck), wait = h.due - t;
    const ready = wait > -0.05 && wait < LEAD ? 1 - Math.max(0, wait) / LEAD : 0;
    let lift = 0, turn = 0;
    if (!still.matches) {
      lift = 23 * h.power * swell(u + 0.03, 0.15) - 3.5 * ready;
      turn = 40 * h.power * swell(u + 0.03, 0.09) - 9 * ready;
    }
    // Follow the stroke closely, so a bell rung again mid-swing carries on from where it is.
    const follow = 1 - Math.exp(-dt * 48);
    h.lift += (lift - h.lift) * follow;
    h.turn += (turn - h.turn) * follow;
    h.moving = Math.abs(h.lift) > 0.08 || Math.abs(h.turn) > 0.15;
    h.shine = h.power * Math.exp(-u * 4.2);   // candlelight running round the brass
    const busy = h.moving || h.shine > 0.02, dirty = busy || h.busy;
    h.busy = busy;
    h.waiting = wait > 0;
    return dirty;
  }

  function paintHand(h) {
    const { k, moving, shine } = h, up = moving ? h.lift : 0, lean = moving ? h.turn * h.out : 0;
    const grow = 1 + Math.max(0, up) * 0.0052;
    const x = h.fx * k + h.dx + up * 0.34 * h.out * k, y = h.fy * k + h.dy - up * k;
    if (!moving) {
      ctx.save();
      ctx.translate(h.dx, h.dy);
      ctx.scale(k, k);
      stamp(h, h.x, h.y);
      ctx.restore();
    } else {
      // The forearm follows the glove.
      const size = Math.min(1, h.sh / 150), wx = x - Math.sin(lean * Math.PI / 180) * 6 * k, wy = y + 11 * k * size;
      const ex = (h.fx + h.out * 27 * size) * k + h.dx, ey = (h.fy + 21 * size) * k + h.dy;
      const g = ctx.createLinearGradient(0, wy - 12 * k * size, 0, wy + 16 * k * size);
      g.addColorStop(0, h.sleeve[0]);
      g.addColorStop(1, h.sleeve[1]);
      ctx.globalAlpha = Math.min(1, Math.abs(up) / 5);
      ctx.strokeStyle = g;
      ctx.lineCap = "round";
      ctx.lineWidth = 19 * size * k;
      ctx.beginPath();
      ctx.moveTo(ex, ey);
      ctx.lineTo(wx + h.out * 7 * size * k, wy);
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(lean * Math.PI / 180);
      ctx.scale(k * grow, k * grow);
      stamp(h, h.x - h.fx, h.y - h.fy);
      ctx.restore();
    }
    if (shine > 0.02) {
      const reach = (h.fy - h.y - 14) * k * grow, a = lean * Math.PI / 180, r = h.sw * 0.42 * k;
      ctx.globalCompositeOperation = "lighter";
      glow(ctx, x + Math.sin(a) * reach, y - Math.cos(a) * reach, r, r, "#ffc866", shine * 0.5);
      ctx.globalCompositeOperation = "source-over";
    }
  }

  function draw(ms) {
    frame = 0;
    if (!visible || !width) return;
    const t = ms / 1000, dt = Math.min(0.05, Math.max(0, t - last));
    last = t;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    if (fresh) ctx.clearRect(0, 0, width, height);
    const changed = hands.filter(h => moveHand(h, t, dt) || fresh);
    let busy = hands.some(h => h.busy || h.waiting);
    if (cast.size && changed.length) {
      ctx.save();
      ctx.beginPath();
      changed.forEach(h => ctx.rect(h.x0, h.y0, h.x1 - h.x0, h.y1 - h.y0));
      ctx.clip();
      changed.forEach(h => ctx.clearRect(h.x0, h.y0, h.x1 - h.x0, h.y1 - h.y0));
      const near = h => changed.some(o => h.x0 < o.x1 && o.x0 < h.x1 && h.y0 < o.y1 && o.y0 < h.y1);
      for (let i = 23; i >= 0; i--) if (near(hands[i])) paintHand(hands[i]);
      ctx.translate(left, top);
      ctx.scale(scale, scale);
      for (const [sx, sy, sw, sh, x, y] of plate.front) stamp({ sx, sy, sw, sh }, x, y);
      ctx.restore();
    }
    fresh = false;
    // The standing bells' glints lie over them, below the hem.
    if (hem < height) ctx.clearRect(0, hem, width, height - hem);
    bells.forEach((b, i) => {
      const age = Math.max(0, t - b.struck), lit = age < 0.9 ? 1 - age / 0.9 : 0;
      if (lit) {
        ctx.globalCompositeOperation = "lighter";
        glow(ctx, b.x, b.y - b.size * 0.42, b.size * 0.52, b.size * 0.62, "#ffc45c", lit * lit * 0.6 * b.power);
        ctx.globalCompositeOperation = "source-over";
      }
      if (b.lit !== lit) {
        b.lit = lit;
        set(bulbs[i].halo, { r: (2 + lit * 13) * Math.min(1, plate.tree[0] * scale + 0.2), opacity: lit * 0.95 });
        bulbs[i].g.classList.toggle("on", lit > 0.05);
        b.g.classList.toggle("rung", age < 0.6);
      }
      const told = Math.max(0, Math.min(1, (b.labelUntil - t) * 5));
      if (b.told !== told) b.label.style.opacity = b.told = told;
      busy = busy || lit > 0 || told > 0;
    });
    ringers.forEach(r => {
      const on = r.hands.some(h => t - h.struck < 0.6 || h.due > t);
      if (r.on !== on) r.g.classList.toggle("rung", r.on = on);
    });
    if (busy) wake();
  }

  // Which hand takes this bell.
  function handFor(b) {
    const r = ringers[ownerOf(b.midi)], [a, z] = r.hands;
    if (b.midi === r.spec.from) return a;
    if (b.midi === r.spec.to) return z;
    return Math.max(a.struck, a.due) <= Math.max(z.struck, z.due) ? a : z;
  }

  return {
    mount(host, tap) {
      scene = host;
      rank = host.querySelector(".rank");
      canvas = host.querySelector(".hands");
      ctx = canvas.getContext("2d");
      svg = host.querySelector("svg");
      svg.innerHTML = `<defs><radialGradient id="lamp"><stop stop-color="#fff3cf"/><stop offset=".3" stop-color="#ffd37a" stop-opacity=".75"/><stop offset="1" stop-color="#ffb13d" stop-opacity="0"/></radialGradient></defs>
        <g class="tree">${bells.map(() => `<g class="bulb"><circle class="halo" r="2.2" opacity="0" fill="url(#lamp)"/></g>`).join("")}</g>
        ${RINGERS.map(r => `<g class="ringer" role="button" tabindex="0"><path class="hit" fill="transparent"/><text class="range" text-anchor="middle">${Arranger.name(r.from)} to ${Arranger.name(r.to)}</text></g>`).join("")}
        ${bells.map(() => `<g class="handbell"><path class="hit" fill="transparent"/><text opacity="0" text-anchor="middle"></text></g>`).join("")}`;
      bulbs = Array.from(svg.querySelectorAll(".bulb"), g => ({ g, halo: g.firstElementChild }));
      svg.querySelectorAll(".ringer").forEach((g, i) => {
        const r = ringers[i];
        Object.assign(r, { g, hit: g.firstElementChild, range: g.lastElementChild });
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
      sheet.onload = () => { castHands(); wake(); };
      sprite.onload = () => { if (width) paintRank(); wake(); };
      new ResizeObserver(layout).observe(host);
      new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; wake(); }).observe(host);
      layout();
    },
    lift(midi, lead) {
      const b = bells[midi - LOW];
      b.hand = handFor(b);
      b.due = b.hand.due = clock() + lead;
      wake();
    },
    ring(midi, velocity = 0.8) {
      const b = bells[midi - LOW], h = b.due > -10 && b.hand || handFor(b);
      b.hand = h;
      b.struck = h.struck = clock();
      b.due = h.due = -10;
      b.power = h.power = Math.min(1, 0.6 + velocity * 0.45);
      wake();
    },
    say(midi) {
      const b = bells[midi - LOW], h = b.hand || handFor(b);
      b.label.textContent = Arranger.name(midi);
      set(b.label, { x: h.fx * h.k + h.dx, y: (h.y - 30) * h.k + h.dy });
      b.labelUntil = clock() + 1;
      wake();
    },
    hush() {
      bells.forEach(b => {
        b.struck = b.due = -10;
        b.labelUntil = 0;
        b.g.classList.remove("rung");
      });
      hands.forEach(h => { h.struck = h.due = -10; });
      ringers.forEach(r => { r.on = false; r.g.classList.remove("rung"); });
      wake();
    }
  };
})();
