/* Seven playable instruments, each covering a neighbouring group of pitches.
   The bell atlas contains 32 Cycles renders from -14 to 48 degrees, in 2° steps.
   The wooden grip is the pivot and the clapper swings inside the shell. */
const Choir = (() => {
  const ranges = [48, 53, 58, 64, 69, 74, 79, 85];
  const bells = ranges.slice(0, -1).map((from, i) => ({
    from, to: ranges[i + 1] - 1, next: from, struck: -10, due: -10, labelUntil: 0, power: 0, rise: 0
  }));
  const bellFor = midi => bells.find(b => midi >= b.from && midi <= b.to);
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const clock = () => performance.now() / 1000;
  // The window, mantel and tree produce different reflections on the brass.
  const atlases = ["art/window.webp", "art/bells.webp", "art/tree.webp"].map(src => {
    const image = new Image();
    image.src = src;
    return image;
  });
  const upright = {
    w: 1122, h: 1402,
    candles: [[37,632],[70,705],[102,740],[740,621]],
    lights: [[966,854],[1078,838],[876,790],[1069,765],[885,755],[933,728],[876,724],[1108,696],[1034,683],[1003,670],[912,669],[928,658],[897,636],[1012,604],[1096,568],[1042,553],[960,542],[1025,512],[1078,496],[1044,461],[982,428],[1102,413],[1032,399],[958,379],[1045,358],[995,324],[1037,314],[1079,309],[1046,265],[1054,243],[1028,230],[1096,227],[1013,192],[973,181],[1012,130],[1038,95],[1069,34]]
  };
  const wide = {
    w: 1902, h: 827,
    candles: [[70,405],[105,472],[157,530],[1237,381]],
    lights: [[1720,657],[1494,664],[1587,637],[1464,636],[1532,608],[1889,540],[1701,520],[1509,490],[1697,483],[1795,467],[1494,444],[1870,438],[1567,419],[1633,403],[1885,370],[1653,345],[1748,310],[1838,254],[1759,258],[1666,251],[1576,236],[1741,215],[1654,196],[1829,180],[1809,169],[1575,156],[1742,129],[1812,115],[1784,92],[1671,89],[1730,74],[1666,64],[1756,45],[1693,44],[1677,30],[1705,17],[1882,12]]
  };
  let canvas, ctx, svg, bulbs, candles, visible = true, frame, width, height;
  const wake = () => { if (visible && !frame) frame = requestAnimationFrame(draw); };
  const set = (node, attrs) => {
    for (const key in attrs) node.setAttribute(key, attrs[key]);
  };

  // Keep the lights registered to the two different photographs. The hit
  // areas are independent of the animation so a moving bell stays playable.
  function layout() {
    width = svg.clientWidth;
    height = svg.clientHeight;
    if (!width || !height) return;
    const portrait = width / height <= 1.38;
    const room = portrait ? upright : wide;
    svg.parentNode.classList.toggle("upright", portrait);
    const ratio = Math.min(devicePixelRatio, 1.75, 2400 / width);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    set(svg, { viewBox: '0 0 ' + width + ' ' + height });
    const place = ([x, y]) => 'translate(' + x * width / room.w + ' ' + y * height / room.h + ')';
    bulbs.forEach((b, i) => set(b.g, {transform: place(room.lights[i])}));
    candles.forEach((g, i) => set(g, {transform: place(room.candles[i])}));
    const span = Math.min(width * .89, height * 1.94);
    // Pack larger bass bells a little farther apart.
    let left = (width - span) / 2;
    bells.forEach((b, i) => {
      const back = portrait && i >= 3;
      const slot = portrait ? Math.min(width * .227, height * .213) : span / 7 * (1.21 - .07 * i);
      b.back = back;
      b.atlas = portrait ? (back ? [0,1,1,2][i-3] : i) : i < 2 ? 0 : i < 5 ? 1 : 2;
      b.size = portrait ? slot * (back ? .86 : .98) * (1 - (back ? i-3 : i) * .038) : slot * .89;
      b.x = portrait ? width / 2 + slot * (back ? i - 4.5 : i - 1) : left + slot / 2;
      b.y = height * (portrait ? back ? .694 : .903 : .883) - (portrait ? 0 : Math.sin(i * Math.PI / 6) * height * .019);
      left += slot;
      const w = Math.max(44, slot * .96);
      // Taper around the grip to leave the rear row reachable on phones.
      const neck = portrait && !back ? w * .25 : w * .47;
      set(b.hit, {transform: 'translate(' + b.x + ' ' + b.y + ')',
        d: `M${-w/2} 3 V${-b.size*.62} L${-neck} ${-b.size*.85} V${-b.size*1.5} H${neck} V${-b.size*.85} L${w/2} ${-b.size*.62} V3 Z`});
      set(b.label, {x:b.x, y:b.y-b.size*1.84});
    });
    // Resizing clears the canvas. Repaint within this ResizeObserver
    // callback so that rotation never presents an empty table.
    if (frame) cancelAnimationFrame(frame);
    draw(performance.now());
  }

  function glow(x, y, rx, ry, color, alpha) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(rx, ry);
    const g = ctx.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0, color);
    g.addColorStop(1, "transparent");
    ctx.fillStyle = g;
    ctx.globalAlpha = alpha;
    ctx.fillRect(-1,-1,2,2);
    ctx.restore();
  }

  function paint(b, t) {
    const atlas = atlases[b.atlas].naturalWidth ? atlases[b.atlas] : atlases[1];
    const age = Math.max(0, t - b.struck), d = b.size;
    const strength = b.power * Math.exp(-age * 3);
    // Prepare on the audio scheduler's lead time. The impulse and damped
    // return are functions of time, so a dropped frame never delays a note.
    const prep = b.due > t ? Math.max(0, 1 - (b.due - t) / .11) : 0;
    const swing = age < 1.1 ? Math.sin(age * 14) * Math.exp(-3.8 * age) : 0;
    const angle = still.matches ? 0 : Math.max(-14, 64 * b.power * swing - 8 * prep);
    const target = Math.max(prep * .16, strength * (.18 + .39 * Math.sin(Math.min(1, age * 4) * Math.PI)));
    // Smooth the vertical path across manual taps and rapid repeated notes.
    const dt = Math.max(0, t - (b.time ?? t));
    b.time = t;
    b.rise += (target - b.rise) * (1 - Math.exp(-dt * 36));
    const rise = still.matches || (age >= 1.5 && !prep) ? 0 : b.rise;
    const index = Math.round((angle + 14) / 2);
    const x = b.x, y = b.y - d * rise;
    const image = () => ctx.drawImage(atlas, index % 8 * 288, Math.floor(index / 8) * 416, 288,416,
      -d * 144/221, -d * 367/221, d * 288/221, d * 416/221);
    // A faint inverted image on the lacquer, and contact shadows which
    // soften and open as the instrument clears the table.
    ctx.save();
    ctx.translate(x, b.y + d * rise);
    ctx.scale(1,-.85);
    ctx.globalAlpha = (b.back ? .075 : .2) * (1 - rise);
    image();
    ctx.restore();
    glow(x, b.y, d*.87, d*.156, "#080200", .96-rise);
    glow(x, b.y, d*.63, d*.095, "#050100", Math.max(0,1-rise*4));
    if (strength > .015) {
      ctx.globalCompositeOperation = "lighter";
      glow(x, b.y, d*.81, d*.21, "#ff941d", strength*.84);
      glow(x, y-d*.55, d*.98, d*.96, "#ff9c28", strength*.86);
      ctx.globalCompositeOperation = "source-over";
    }
    ctx.save();
    ctx.translate(x, y);
    image();
    ctx.restore();
    if (strength > .02) {
      ctx.globalCompositeOperation = "lighter";
      glow(x-d*.26, y-d*.53, d*.4, d*.47, "#ffdf88", strength*.8);
      ctx.globalCompositeOperation = "source-over";
    }
    b.label.style.opacity = Math.max(0, Math.min(1,(b.labelUntil-t)*5));
    b.g.classList.toggle("rung", age < .6);
  }

  function draw(ms) {
    frame = 0;
    if (!visible || !atlases[1].naturalWidth) return;
    const t = ms / 1000;
    const active = bells.some(b => t - b.struck < 1.6 || b.due > t || b.labelUntil > t);
    ctx.clearRect(0,0,width,height);
    for (let i = bells.length-1; i >= 0; i--) paint(bells[i], t);
    for (const b of bulbs) {
      if (!b.on) continue;
      const level = Math.min(1, Math.exp((b.on - t) * 3.6));
      set(b.halo, {r: 6 + level * Math.max(18, width*.028), opacity: level});
      if (level < .01) b.on = 0;
    }
    if (active) wake();
  }

  return {
    mount(host, tap) {
      canvas = host.querySelector("canvas");
      ctx = canvas.getContext("2d");
      svg = host.querySelector("svg");
      const snow = host.querySelector(".snow");
      for (let i = 0; i < 34; i++) {
        const flake = document.createElement("i");
        flake.style.left = (i * 47 % 92) + "%";
        flake.style.animationDuration = (6 + i % 8) + "s";
        flake.style.animationDelay = -i * 1.77 + "s";
        snow.appendChild(flake);
      }
      svg.innerHTML = `<defs><radialGradient id="light">
        <stop stop-color="#fffde7"/><stop offset=".17" stop-color="#ffdd85" stop-opacity=".9"/>
        <stop offset=".5" stop-color="#ff941f" stop-opacity=".42"/><stop offset="1" stop-color="#ff7800" stop-opacity="0"/>
        </radialGradient></defs>
        <g class="tree">${wide.lights.map(() => '<g class="bulb"><circle r="6" opacity="0" fill="url(#light)"/></g>').join("")}</g>
        ${wide.candles.map((_,i) => `<g class="flame"><circle style="animation-delay:-${i*.47}s" fill="url(#light)" r="32"/></g>`).join("")}
        ${bells.map(() => `<g class="ringer" role="button" tabindex="0">
          <path class="hit" fill="transparent"/><text opacity="0" text-anchor="middle"></text></g>`).join("")}`;
      bulbs = Array.from(svg.querySelectorAll(".bulb"), g => ({g, halo:g.firstElementChild, on:0}));
      candles = Array.from(svg.querySelectorAll(".flame"));
      svg.querySelectorAll(".ringer").forEach((g, i) => {
        const b = bells[i];
        Object.assign(b, {g, hit:g.firstElementChild, label:g.lastElementChild});
        set(g, {"aria-label": "Ring the bells from " + Arranger.name(b.from) + " to " + Arranger.name(b.to)});
        const play = () => {
          tap(b.next);
          b.next = b.next === b.to ? b.from : b.next+1;
        };
        g.addEventListener("click", play);
        g.addEventListener("keydown", e => {
          if (e.key !== "Enter" && e.key !== " ") return;
          e.preventDefault();
          if (!e.repeat) play();
        });
      });
      atlases.forEach(image => { image.onload = wake; });
      new ResizeObserver(layout).observe(host);
      new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; wake(); }).observe(host);
      layout();
    },
    lift(midi, lead) {
      bellFor(midi).due = clock() + lead;
      wake();
    },
    ring(midi, velocity = .8) {
      const b = bellFor(midi);
      b.struck = clock();
      b.due = -10;
      b.power = Math.min(1, .53 + velocity * .52);
      bulbs[midi-ranges[0]].on = b.struck;
      wake();
    },
    say(midi) {
      const b = bellFor(midi);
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
      bulbs.forEach(b => { b.on = 0; set(b.halo, {opacity:0,r:6}); });
      wake();
    }
  };
})();
