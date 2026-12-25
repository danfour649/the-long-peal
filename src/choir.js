/* ================= The parlour =================
   Seven ringers at a long table, in front of an old-school Christmas tree. Each has
   charge of five or six neighbouring bells, the lower ones in one hand and the higher
   ones in the other. The tree carries thirty-seven lights, one for every bell, and each
   glows when its bell is struck. Tap a ringer to ring one of theirs.

   The room is drawn to the exact shape of its frame, so it fills a tall phone, a phone
   on its side and a wide screen alike, with no empty bars. */
const Choir = (() => {
  const still = matchMedia("(prefers-reduced-motion: reduce)"), small = matchMedia("(hover: none) and (pointer: coarse)");

  const curls = (fill, ...spots) => `<g fill="${fill}">${spots.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join("")}</g>`;
  const cap = fill => `<path fill="${fill}" d="M-14.8-66C-17-89 17-89 14.8-66 12-75 5-79-2-78-8-77-13-73-14.8-66Z"/>`;
  const RINGERS = [
    { name: "Nell", from: 48, to: 52, skin: "#efc3a0", knit: "#8f1d2c", trim: "#f0d48a",
      back: curls("#cfc8bf", [0, -88, 7.5]),
      front: cap("#ddd6cc") + `<g fill="none" stroke="#6a4a2a" stroke-width="1.2"><circle cx="-5.4" cy="-68" r="4.3"/><circle cx="5.4" cy="-68" r="4.3"/><path d="M-1.1-68.4h2.2"/></g>` },
    { name: "Tom", from: 53, to: 57, skin: "#c68654", knit: "#1f5a3a", trim: "#f3e2b8",
      front: `<path fill="#2a1a12" d="M-14.4-69C-14-50-7-49 0-49S14-50 14.4-69C12-61 7-63.5 0-63.5S-12-61-14.4-69Z"/><path d="M-3.6-59.6q3.6 3 7.2 0" fill="none" stroke="#c68654" stroke-width="1.4" stroke-linecap="round"/><path fill="#6f5236" d="M-16-75C-16-91 12-94 16.5-78L23-74.5Q8-79-16-75Z"/><path fill="#57402a" d="M-16-75Q8-79 23-74.5 8-76-16-73Z"/>` },
    { name: "Bess", from: 58, to: 63, skin: "#f4cfad", knit: "#b42332", trim: "#fff1cf",
      back: curls("#a8481f", [-14, -76, 8], [14, -76, 8], [-17, -65, 7.5], [17, -65, 7.5], [-16, -54, 7], [16, -54, 7], [0, -84, 10], [-9, -83, 8], [9, -83, 8]),
      front: curls("#b9552a", [-8, -80, 5.5], [0, -82, 6], [8, -80, 5.5]) },
    { name: "Will", from: 64, to: 68, skin: "#8d5a3a", knit: "#2b6a47", trim: "#f0c14a",
      front: `<path fill="#a51f2e" d="M-15.4-73C-16-97 16-97 15.4-73Z"/><rect fill="#f6e6c4" x="-16.6" y="-78.5" width="33.2" height="7.5" rx="3.6"/><path stroke="#dcc697" stroke-width="1" d="M-11-78v6.5M-5.5-78v6.5M0-78v6.5M5.5-78v6.5M11-78v6.5"/><circle fill="#f6e6c4" cy="-94" r="5.4"/>` },
    { name: "Ada", from: 69, to: 73, skin: "#f3d0b0", knit: "#9e2433", trim: "#cfe3c4",
      back: `<g stroke="#d9b463" stroke-width="7.5" stroke-linecap="round" fill="none"><path d="M-14-68C-19-58-17-50-18-40M14-68C19-58 17-50 18-40"/></g><g stroke="#b98f3e" stroke-width="1.2"><path d="M-21-58l7 3M-21-51l7 3M21-58l-7 3M21-51l-7 3"/></g>`,
      front: cap("#dfbd6e") + `<path d="M0-83V-77" stroke="#b98f3e"/><g fill="#1f5a3a"><circle cx="-18" cy="-40" r="3.2"/><circle cx="18" cy="-40" r="3.2"/></g>` },
    { name: "Hugh", from: 74, to: 78, skin: "#d9a06e", knit: "#1c5134", trim: "#e6555f",
      front: `<path fill="#b8b0a6" d="M-14.6-66C-15-73-14-77-12-78L-12-68ZM14.6-66C15-73 14-77 12-78L12-68Z"/><path fill="#8c8379" d="M-8-61.5C-5-65.5-1.5-64.5 0-62.5 1.5-64.5 5-65.5 8-61.5 5-60.2 1.5-60.6 0-62 -1.5-60.6-5-60.2-8-61.5Z"/><path fill="#c02637" d="M-15-76C-13-98 8-105 23-88 15-90 14-83 15.5-76Z"/><rect fill="#fff6e2" x="-17" y="-80" width="34" height="8" rx="4"/><circle fill="#fff6e2" cx="23" cy="-86" r="4.8"/>` },
    { name: "Peg", from: 79, to: 84, skin: "#c98d62", knit: "#a51f2e", trim: "#8fd0b0",
      back: curls("#23150e", [-17, -74, 7.5], [17, -74, 7.5]),
      front: cap("#2e1c12") + `<path fill="none" stroke="#8a5a32" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" d="M-7-83L-11-97M-9.5-91L-16-95M7-83L11-97M9.5-91L16-95"/><path d="M-13.5-76Q0-90 13.5-76" fill="none" stroke="#c02637" stroke-width="2.6"/>` }
  ];
  const LOW = RINGERS[0].from;
  const ringerOf = midi => RINGERS.findIndex(r => midi >= r.from && midi <= r.to);

  /* ---------- Furniture ---------- */
  const n1 = x => Math.round(x * 10) / 10;
  const seeded = s => () => (s = s * 16807 % 2147483647) / 2147483647;

  const GLASS = ["#ff5a4f", "#ffd257", "#58c7ff", "#ff9a3c", "#7fe08a", "#ff8fc0"];
  const DEFS = `<defs>${GLASS.map((c, i) => `<radialGradient id="glass${i}"><stop stop-color="${c}"/><stop offset=".35" stop-color="${c}" stop-opacity=".55"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`).join("")}
    <pattern id="tartan" width="28" height="28" patternUnits="userSpaceOnUse">
      <path fill="#1d4a32" d="M0 0h28v28H0z"/><path fill="#8f1d2c" d="M0 0h28v7H0z"/><path fill="#8f1d2c" fill-opacity=".72" d="M0 0h7v28H0z"/>
      <path fill="#0f2f1f" fill-opacity=".55" d="M0 16h28v5H0zM16 0h5v28h-5z"/><path fill="#e2b13c" d="M0 11h28v1.3H0zM11 0h1.3v28H11z"/><path fill="#f6e6c4" fill-opacity=".6" d="M0 25h28v.8H0zM25 0h.8v28H25z"/>
    </pattern>
    <pattern id="paper" width="36" height="36" patternUnits="userSpaceOnUse">
      <path fill="#f5e6c6" d="M0 0h36v36H0z"/><path fill="#efdcb4" d="M0 0h18v36H0z"/><g fill="#b98a56" fill-opacity=".34"><path d="M27 12q-5-1-5-6 5 1 5 6 0-5 5-6 0 5-5 6zM9 30q-5-1-5-6 5 1 5 6 0-5 5-6 0 5-5 6z"/></g>
    </pattern>
    <pattern id="brick" width="24" height="16" patternUnits="userSpaceOnUse"><path fill="#6e3527" d="M0 0h24v16H0z"/><path fill="#9c4d38" d="M.7.7h22.6v6.6H.7zM0 8.7h11.3v6.6H0zM12.7 8.7H24v6.6H12.7z"/></pattern>
    <linearGradient id="brass"><stop stop-color="#b87a1f"/><stop offset=".32" stop-color="#ffe59a"/><stop offset=".62" stop-color="#e6ac3c"/><stop offset="1" stop-color="#9c6418"/></linearGradient>
    <linearGradient id="night" x2="0" y2="1"><stop stop-color="#0f1b3a"/><stop offset="1" stop-color="#36508a"/></linearGradient>
    <linearGradient id="fir" x2="0" y2="1"><stop stop-color="#2f7a4c"/><stop offset="1" stop-color="#123f26"/></linearGradient>
    <linearGradient id="cloth" x2="0" y2="1"><stop stop-color="#9c2233"/><stop offset="1" stop-color="#641020"/></linearGradient>
    <linearGradient id="baize" x2="0" y2="1"><stop stop-color="#215c3d"/><stop offset="1" stop-color="#123423"/></linearGradient>
    <linearGradient id="boards" x2="0" y2="1"><stop stop-color="#8a5a32"/><stop offset="1" stop-color="#4e2f18"/></linearGradient>
    <radialGradient id="warm"><stop stop-color="#ffdf8f" stop-opacity=".75"/><stop offset="1" stop-color="#ffdf8f" stop-opacity="0"/></radialGradient>
    <radialGradient id="ember"><stop stop-color="#ff9a3c" stop-opacity=".7"/><stop offset="1" stop-color="#ff9a3c" stop-opacity="0"/></radialGradient>
    <radialGradient id="dusk" cy=".42" r=".78"><stop offset=".55" stop-color="#2a1408" stop-opacity="0"/><stop offset="1" stop-color="#2a1408" stop-opacity=".36"/></radialGradient>
  </defs>`;

  const bow = (x, y, s = 1, fill = "#b3202f") => `<g transform="translate(${n1(x)} ${n1(y)}) scale(${s})" fill="${fill}"><path d="M0 0C-5-8-15-8-14 0S-5 8 0 0C5-8 15-8 14 0S5 8 0 0Z"/><path d="M-1 1L-8 17-3 15-1 19ZM1 1L8 17 3 15 1 19Z" fill-opacity=".85"/><circle r="3.2" fill="#8a1422"/></g>`;

  // A rope of fir hung in swags, with a bow and berries at every nail.
  function garland(x0, x1, y, drop, bays) {
    const w = (x1 - x0) / bays, rnd = seeded(7);
    let rope = `M${n1(x0)} ${y}`, sprigs = "", berries = "", bows = "";
    for (let i = 0; i < bays; i++) {
      const a = x0 + i * w;
      rope += `Q${n1(a + w / 2)} ${y + drop * 2} ${n1(a + w)} ${y}`;
      for (let t = 0.03; t < 1; t += 0.045) {
        const x = a + w * t, yy = y + 4 * drop * t * (1 - t);
        sprigs += `M${n1(x)} ${n1(yy)}l${n1(rnd() * 12 - 6)} ${n1(5 + rnd() * 6)}M${n1(x)} ${n1(yy)}l${n1(rnd() * 12 - 6)} ${n1(-4 - rnd() * 4)}`;
        if (rnd() < 0.24) berries += `<circle cx="${n1(x)}" cy="${n1(yy + 3)}" r="2.3"/>`;
      }
      bows += bow(a, y, 0.72);
    }
    return `<path d="${rope}" fill="none" stroke="#1b5433" stroke-width="9" stroke-linecap="round"/><path d="${sprigs}" fill="none" stroke="#2f7a4c" stroke-width="2.2" stroke-linecap="round"/><g fill="#d6303f">${berries}</g>${bows}${bow(x1, y, 0.72)}`;
  }

  // Drawn 100 wide and 124 high. The snow is a single path of dots, redrawn as it falls.
  const windowPane = (x, y, s) => `<g transform="translate(${n1(x)} ${n1(y)}) scale(${n1(s * 100) / 100})">
    <path fill="url(#night)" d="M0 0h100v124H0z"/><circle cx="72" cy="28" r="11" fill="#fff3cf"/><circle cx="67" cy="25" r="10" fill="#1a2a52"/>
    <path d="M14 18h0M34 34h0M50 12h0M88 52h0M24 54h0M60 48h0" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/>
    <path fill="#7d93c4" d="M0 92Q26 74 54 88T100 82v42H0z"/><path fill="#2b2038" d="M20 86v-12l8-8 8 8v12zM60 88v-9l7-7 7 7v9z"/><path fill="#ffcf6a" d="M25 76h5v5h-5zM65 80h4v4h-4z"/><path fill="#e9effb" d="M0 104q30-16 58-6t42-4v30H0zM19 75l9-9 9 9-2 1-7-6-7 6zM59 80l8-8 8 8-2 1-6-5-6 5z"/>
    <path class="snow" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>
    <path fill="none" stroke="#6a4324" stroke-width="6" d="M0 0h100v124H0z"/><path stroke="#6a4324" stroke-width="3.6" d="M50 0v124M0 62h100"/>
    <path fill="url(#tartan)" d="M-12-10H18Q20 46-2 92L-12 124ZM112-10H82Q80 46 102 92L112 124Z"/><path fill="none" stroke="#e2b13c" stroke-width="3" d="M-10 88L2 84M110 88L98 84"/>
    <path stroke="#4c2f18" stroke-width="5" stroke-linecap="round" d="M-18-11H118"/><circle cx="-19" cy="-11" r="4" fill="#d4a017"/><circle cx="119" cy="-11" r="4" fill="#d4a017"/>
    <path fill="#7a4e2b" d="M-10 124h120v8H-10z"/>
    <g transform="translate(66 124)"><path class="tail" d="M14-5C24-4 22 12 17 18" fill="none" stroke="#c96a22" stroke-width="5" stroke-linecap="round"/><path fill="#e08a36" d="M-18 0C-20-14-6-17 4-15S19-8 17 0Z"/><path d="M2-14l1 6M8-14l1 6M13-11l0 5" stroke="#b85c1c" stroke-width="2" stroke-linecap="round"/><circle cx="-13" cy="-9" r="8" fill="#e08a36"/><path fill="#e08a36" d="M-20-12l0-8 6 4zM-6-12l0-8-6 4z"/><path d="M-18-9q1.5 2 3 0M-11-9q1.5 2 3 0M-14-5.5h2" fill="none" stroke="#5a2c0c" stroke-width="1.1" stroke-linecap="round"/></g>
  </g>`;

  const stocking = (x, fill, tilt) => `<g transform="translate(${x} 9) rotate(${tilt})"><path fill="${fill}" d="M-7 0H7V24C7 28 9 29 14 31 20 34 17 42 10 42H-1C-6 42-7 38-7 33Z"/><path fill="#fbeed0" d="M-9-1H9V8H-9Z"/><path stroke="#fbeed0" stroke-width="1.6" stroke-dasharray="2.5 2.5" d="M-7 17H7"/></g>`;
  // The mantelshelf is at the origin; the fire burns below it and a wreath hangs above.
  function fireplace(x, y, s, foot) {
    const down = (foot - y) / s, rnd = seeded(23);
    let wreath = "";
    for (let i = 0; i < 46; i++) {
      const a = i / 46 * Math.PI * 2, r = 20 + rnd() * 5;
      wreath += `M${n1(Math.cos(a) * r)} ${n1(Math.sin(a) * r)}l${n1(Math.cos(a + 1) * 8)} ${n1(Math.sin(a + 1) * 8)}M${n1(Math.cos(a) * r)} ${n1(Math.sin(a) * r)}l${n1(Math.cos(a - 2) * 6)} ${n1(Math.sin(a - 2) * 6)}`;
    }
    const berries = [0.4, 1.5, 2.7, 3.6, 4.7, 5.8].map(a => `<circle cx="${n1(Math.cos(a) * 22)}" cy="${n1(Math.sin(a) * 22)}" r="2.8"/>`).join("");
    const candle = cx => `<path fill="#fff6e2" d="M${cx - 3}-20h6v20h-6z"/><circle cx="${cx}" cy="-27" r="13" fill="url(#warm)"/><path fill="#ffb53c" d="M${cx}-34q5 7 0 12-5-5 0-12z"/>`;
    return `<g transform="translate(${n1(x)} ${n1(y)}) scale(${n1(s * 100) / 100})">
      <path fill="#ead5ab" d="M-82-400H82V0H-82z"/><path fill="none" stroke="#d3b782" stroke-width="2" d="M-82-400V0M82-400V0"/>
      <g transform="translate(0 -62)"><circle r="21" fill="none" stroke="#1b5433" stroke-width="12"/><path d="${wreath}" fill="none" stroke="#2f7a4c" stroke-width="2.2" stroke-linecap="round"/><g fill="#d6303f">${berries}</g>${bow(0, 20, 0.95)}</g>
      <path fill="#fbf0d6" d="M-82 8H82V${n1(down)}H-82z"/><path fill="url(#brick)" d="M-64 24H64V${n1(down)}H-64z"/><path fill="#1c0f0b" d="M-44 ${n1(down)}V74Q-44 48 0 48T44 74V${n1(down)}z"/>
      <circle class="embers" cy="112" r="78" fill="url(#ember)"/>
      <g transform="translate(0 ${n1(Math.min(down, 142))})"><path fill="#4a2a16" d="M-34-8h68v8h-68zM-26-15h52v8h-52z"/><path class="flame" fill="#f0622a" d="M-28-10C-34-34-18-38-16-56-6-48-6-40-2-34 2-46 8-52 8-66 22-52 32-34 26-10Z"/><path class="flame" fill="#ffb53c" d="M-17-10C-22-26-10-32-8-42 0-34 2-28 5-26 9-32 10-36 11-40 19-30 20-20 16-10Z"/><path class="flame" fill="#fff0b0" d="M-8-10C-11-19-4-23-2-29 4-23 9-18 7-10Z"/></g>
      ${candle(-68)}${candle(68)}<path fill="#6a4324" d="M-94-1H94V9H-94z"/><path fill="#8a5a32" d="M-94-1H94V2H-94z"/>
      ${stocking(-52, "#a51f2e", 4)}${stocking(-22, "#1f5a3a", -3)}${stocking(16, "#c9962b", 3)}${stocking(48, "#7e1a28", -4)}</g>`;
  }

  // The tree stands 256 high from star to lowest bough.
  const STRINGS = [[232, 96, 10], [194, 81, 8], [156, 66, 7], [118, 50, 5], [82, 36, 4], [50, 23, 3]];
  function tree(x, y, s) {
    const rnd = seeded(41);
    let boughs = "", needles = "", wires = "", bulbs = "", tinsel = "", baubles = "";
    [[166, 256, 122], [122, 214, 106], [78, 168, 88], [40, 120, 68], [6, 72, 46]].forEach(([y0, y1, w], k) => {
      const teeth = 9 - k, step = w * 2 / teeth;
      let d = `M0 ${y0}Q${w * 0.42} ${y1 - 34} ${w} ${y1}`;
      for (let i = 0; i < teeth; i++) d += `Q${n1(w - step * (i + 0.5))} ${y1 + 13} ${n1(w - step * (i + 1))} ${n1(y1 - (i === teeth - 1 ? 0 : 5))}`;
      d += `Q${-w * 0.42} ${y1 - 34} 0 ${y0}Z`;
      boughs += `<path d="${d}" transform="translate(0 6)" fill="#0b2c1a" fill-opacity=".45"/><path d="${d}" fill="url(#fir)"/>`;
      let blades = "";
      for (let i = 0; i < 30; i++) {
        const v = 0.25 + rnd() * 0.72, yy = y0 + (y1 - y0) * v, xx = (rnd() * 2 - 1) * w * v * v * 0.86;
        blades += `M${n1(xx)} ${n1(yy)}l${n1(xx / w * 9)} ${n1(5 + rnd() * 5)}`;
      }
      boughs += `<path d="${blades}" stroke="#4a9a68" stroke-opacity=".55" stroke-width="1.5" stroke-linecap="round" fill="none"/>`;
    });
    // One light to a bell: the lowest bells along the bottom string, the highest under the star.
    STRINGS.forEach(([yy, w, count], k) => {
      wires += `M${-w} ${yy - 8}Q0 ${yy + 22} ${w} ${yy - 8}`;
      for (let i = 0; i < count; i++) {
        const t = (i + 0.5) / count, bx = -w + 2 * w * t, by = yy - 8 + 60 * t * (1 - t);
        bulbs += `<g class="bulb" transform="translate(${n1(bx)} ${n1(by + 3)})"><circle r="11" fill="url(#glass${(i + k * 2) % 6})" opacity=".4"/><circle r="3.7" fill="${GLASS[(i + k * 2) % 6]}"/><circle cx="-1" cy="-1.2" r="1.2" fill="#fff" fill-opacity=".75"/></g>`;
      }
      if (k < 5) {
        const ty = yy - 24, tw = w * 0.84;
        tinsel += `M${n1(-tw)} ${ty + 5}Q0 ${ty + 24} ${n1(tw)} ${ty - 3}`;
        const many = 5 - k;
        for (let i = 0; i < many; i++) {
          const t = (i + 0.5 + (k % 2 ? 0.16 : -0.12)) / many, fill = ["#c92b3b", "#f0c14a", "#e8eef7", "#2f6fae"][(i + k) % 4];
          baubles += `<g transform="translate(${n1(-tw + 2 * tw * t)} ${n1(ty + 21)})"><path d="M0-8v3" stroke="#d4a017" stroke-width="2"/><circle r="6" fill="${fill}"/><circle cx="-2" cy="-2" r="1.7" fill="#fff" fill-opacity=".7"/></g>`;
        }
      }
    });
    return `<circle cx="${n1(x)}" cy="${n1(y + 130 * s)}" r="${n1(215 * s)}" fill="url(#warm)"/>
      <g class="tree" transform="translate(${n1(x)} ${n1(y)}) scale(${n1(s * 100) / 100})"><circle class="starlight" r="46" fill="url(#warm)"/><path fill="#5c3a20" d="M-10 250h20v40h-20z"/>${boughs}
      <path d="${tinsel}" fill="none" stroke="#e2b13c" stroke-width="3.4" stroke-dasharray="1.5 2.2"/>${baubles}
      <path d="${wires}" fill="none" stroke="#0c2f1b" stroke-width="1.3"/>${bulbs}
      <path d="M0-19L5.2-6 19-5.2 8.5 3.6 12 17 0 9.5-12 17-8.5 3.6-19-5.2-5.2-6Z" fill="#ffe08a" stroke="#d4a017" stroke-width="1.2" stroke-linejoin="round"/></g>`;
  }

  // A table with its cloth, and the choir's music lying open on it.
  function table(x0, x1, top, foot, places, fine) {
    let folds = "", fringe = "";
    for (let x = x0 + 26; x < x1 - 10; x += 44) folds += `M${n1(x)} ${n1(top + 20)}Q${n1(x + 5)} ${n1((top + foot) / 2)} ${n1(x - 2)} ${n1(foot)}`;
    for (let x = x0 + 3; x < x1; x += 6) fringe += `M${n1(x)} ${n1(foot - 1)}v6`;
    const books = places.map(p => `<path transform="translate(${n1(p)} ${n1(top + 1)})" fill="#fffaf0" stroke="#c9ad7c" stroke-width=".8" d="M-15-3Q-7-6 0-2 7-6 15-3L18 6Q8 3 0 7-8 3-18 6Z"/><path transform="translate(${n1(p)} ${n1(top + 1)})" stroke="#8a7a66" stroke-width=".7" d="M-12-1l9 1M-13 2l10 1M12-1l-9 1M13 2l-10 1"/>`).join("");
    return `<path fill="url(#${fine ? "cloth" : "baize"})" d="M${n1(x0)} ${n1(top)}H${n1(x1)}V${n1(foot)}H${n1(x0)}z"/><path d="${folds}" fill="none" stroke="#000" stroke-opacity=".16" stroke-width="7"/>
      ${fine ? `<path fill="url(#tartan)" d="M${n1(x0)} ${n1(top)}H${n1(x1)}v20H${n1(x0)}z"/><path fill="#e2b13c" d="M${n1(x0)} ${n1(top + 20)}H${n1(x1)}v2H${n1(x0)}z"/>` : ""}
      <path d="${fringe}" stroke="#e2b13c" stroke-width="2.4" stroke-linecap="round"/><path fill="#fff" fill-opacity=".18" d="M${n1(x0)} ${n1(top)}H${n1(x1)}v2H${n1(x0)}z"/>${books}`;
  }

  /* ---------- The ringers ---------- */
  function figure(r, i, { x, y, s }) {
    const size = 1.14 - i * 0.062;
    const hand = side => `<g class="hand"><path class="arm" fill="none" stroke="${r.knit}" stroke-width="10.5" stroke-linecap="round"/><g class="held"><circle class="halo" cy="${n1(20 * size)}" r="${n1(31 * size)}" fill="url(#warm)" opacity="0"/>
      <g transform="scale(${n1(size * 100) / 100})"><path fill="#3a2416" d="M-3.6-3Q0-8 3.6-3V9H-3.6z"/><path fill="url(#brass)" d="M-3.8 8C-8.6 9-9 16-9.8 21-10.4 25-13 27-13.6 30.5H13.6C13 27 10.4 25 9.8 21 9 16 8.6 9 3.8 8Z"/><path fill="#a86d1c" d="M-13.8 30H13.8V32.8H-13.8z"/><circle cy="35" r="2.5" fill="#5c1420"/>
      <path class="waves" fill="none" stroke="#e29a1c" stroke-width="2.2" stroke-linecap="round" opacity="0" d="${side < 0 ? "M-19 12q-6 9-2 20M-26 8q-9 13-3 28" : "M19 12q6 9 2 20M26 8q9 13 3 28"}"/></g>
      <circle r="6" fill="#fffaf0" stroke="#dccfb6" stroke-width=".8"/></g></g>`;
    return `<g class="ringer" transform="translate(${n1(x)} ${n1(y)}) scale(${n1(s * 100) / 100})" tabindex="0" role="button" aria-label="${r.name}, who rings ${Arranger.name(r.from)} to ${Arranger.name(r.to)}. Ring the next bell.">
      <path class="hit" fill="none" pointer-events="all" d="M-47-102H47V6H-47z"/>
      <g class="body"><path fill="${r.knit}" d="M-19 14L-21-33Q-20-47-8-49.5H8Q20-47 21-33L19 14Z"/>
        <path d="M-20-20l5-6 5 6 5-6 5 6 5-6 5 6 5-6 5 6M-20-12.5H20" fill="none" stroke="${r.trim}" stroke-width="2" stroke-linejoin="round"/><path d="M-15-6h0M-9-6h0M-3-6h0M3-6h0M9-6h0M15-6h0" stroke="${r.trim}" stroke-width="2.8" stroke-linecap="round"/>
        <g class="head">${r.back ?? ""}<path fill="${r.skin}" d="M-5-58H5V-46H-5z"/><path fill="#000" fill-opacity=".12" d="M-5-54Q0-49 5-54V-50H-5z"/>
          <circle cx="-14" cy="-67" r="3" fill="${r.skin}"/><circle cx="14" cy="-67" r="3" fill="${r.skin}"/><ellipse cy="-68" rx="14.2" ry="15.4" fill="${r.skin}"/>
          <g fill="#e0564f" fill-opacity=".3"><circle cx="-8.6" cy="-62.5" r="3.2"/><circle cx="8.6" cy="-62.5" r="3.2"/></g>
          <g class="eyes" fill="#2a1a12"><ellipse cx="-5.2" cy="-68" rx="1.7" ry="2.1"/><ellipse cx="5.2" cy="-68" rx="1.7" ry="2.1"/></g>
          <path d="M-4.6-60.5q4.6 4.8 9.2 0" fill="none" stroke="#8c3a30" stroke-width="1.6" stroke-linecap="round"/>${r.front ?? ""}</g>
        <path fill="${r.trim}" d="M-10-51Q0-44 10-51L11-45Q0-38-11-45ZM3-45L11-46 13-28 6-27Z"/></g>
      ${hand(-1)}${hand(1)}<g class="says" opacity="0"><rect x="-18" y="-128" width="36" height="21" rx="10.5" fill="#8f1d2c"/><path fill="#8f1d2c" d="M-4-108h8l-4 5z"/><text y="-112.5" text-anchor="middle" font-size="14" fill="#fff8ea"></text></g></g>`;
  }

  /* ---------- Fitting the room to its frame ---------- */
  function plan(w, h) {
    const ratio = w / h;
    if (ratio < 1.15 || w < 480 && ratio < 1.6) {
      let W = 420, H = W / ratio;
      if (H < 392) { H = 392; W = H * ratio; }
      const s = Math.min(1.16, Math.max(0.92, H / 470)), front = H - 58, back = front - 72 * s, crown = back - 100 * s, step = W / 4;
      return { W, H, rail: back - 40 * s, tables: [front, back],
        seats: RINGERS.map((_, i) => i < 4 ? { x: step * (i + 0.5), y: back, s } : { x: step * (i - 3), y: front, s }),
        tree: [W / 2, 62, Math.min(1.16, (back - 52) / 256)],
        window: [22, 76, Math.min(0.86, (crown - 78) / 132)],
        hearth: [W - 50, crown - 42 * s, 0.72] };
    }
    let H = 430, W = H * ratio;
    if (W < 700) { W = 700; H = W / ratio; }
    const s = Math.min(1.3, Math.max(1.06, W / 760)), front = H - 62, crown = front - 102 * s, step = Math.min(150, (W - 24) / 7), left = W / 2 - step * 3;
    return { W, H, rail: front - 62, tables: [front],
      seats: RINGERS.map((_, i) => ({ x: left + step * i, y: front, s })),
      tree: [W / 2, 62, Math.min(1.35, (front - 66) / 262)],
      window: [left + step / 2 - 50 * 1.06, Math.max(74, crown - 150), 1.06],
      hearth: [left + step * 5.5, crown - 46, 1] };
  }

  let host, svg, onTap, seats = [], bulbs = [], snow, tail, flames, embers, starlight, shape = "";
  let last = 0, ambient = 0, energy = 0, onStage = true, looping = false;

  function draw() {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h || shape === w + "x" + h) return;
    shape = w + "x" + h;
    const p = plan(w, h), { W, H, rail } = p, [front, back] = p.tables, floor = front - 8;
    const row = (from, to) => p.seats.slice(from, to).map((seat, k) => figure(RINGERS[from + k], from + k, seat)).join("");
    let panels = "";
    for (let x = (W / 2) % 58 - 58; x < W; x += 58) panels += `M${n1(x + 6)} ${n1(rail + 12)}h46V${n1(floor - 8)}h-46z`;
    const books = p.seats.map(seat => seat.x), bays = Math.max(3, Math.round(W / 150));
    svg.setAttribute("viewBox", `0 0 ${n1(W)} ${n1(H)}`);
    svg.innerHTML = `${DEFS}<path fill="url(#paper)" d="M0 0h${n1(W)}v${n1(H)}H0z"/>
      <path fill="#1d4a32" d="M0 ${n1(rail)}h${n1(W)}V${n1(H)}H0z"/><path d="${panels}" fill="#23573c" stroke="#123423" stroke-width="2"/><path fill="#d4a017" d="M0 ${n1(rail - 4)}h${n1(W)}v5H0z"/>
      <path fill="url(#boards)" d="M0 ${n1(floor)}h${n1(W)}V${n1(H)}H0z"/>
      ${windowPane(...p.window)}${fireplace(...p.hearth, floor)}${tree(...p.tree)}
      <path fill="url(#tartan)" d="M0 0h${n1(W)}v14H0z"/><path fill="#d4a017" d="M0 14h${n1(W)}v3H0z"/>${garland(-W / bays / 2, W + W / bays / 2, 18, 15, bays + 1)}
      <path fill="url(#dusk)" d="M0 0h${n1(W)}v${n1(H)}H0z"/>
      ${back ? row(0, 4) + table(-10, W + 10, back, front, books.slice(0, 4), false) + row(4, 7) + table(10, W - 10, front, H - 14, books.slice(4), true)
             : row(0, 7) + table(Math.max(8, books[0] - 74), Math.min(W - 8, books[6] + 74), front, H - 14, books, true)}`;
    const was = seats;
    seats = Array.from(svg.querySelectorAll(".ringer"), (g, i) => {
      const seat = {
        g, body: g.querySelector(".body"), head: g.querySelector(".head"), eyes: g.querySelector(".eyes"), says: g.querySelector(".says"),
        next: was[i]?.next ?? RINGERS[i].from, nod: 0, nodSide: 1, lean: 0, spoke: 0, blink: 1 + i * 0.9,
        hands: Array.from(g.querySelectorAll(".hand"), (el, k) => ({
          side: k * 2 - 1, arm: el.querySelector(".arm"), held: el.querySelector(".held"), halo: el.querySelector(".halo"), waves: el.querySelector(".waves"),
          lift: 0, up: 0, struck: -9, glow: 0
        }))
      };
      seat.hands.forEach(hand => pose(hand, 0));
      const tap = () => {
        const midi = seat.next;
        seat.next = midi < RINGERS[i].to ? midi + 1 : RINGERS[i].from;
        onTap?.(midi);
      };
      g.addEventListener("click", tap);
      g.addEventListener("keydown", e => {
        if (e.key !== "Enter" && e.key !== " ") return;
        e.preventDefault();
        if (!e.repeat) tap();
      });
      return seat;
    });
    bulbs = Array.from(svg.querySelectorAll(".bulb"), g => ({ g, halo: g.firstElementChild, glow: 0 }));
    snow = svg.querySelector(".snow");
    tail = svg.querySelector(".tail");
    flames = [...svg.querySelectorAll(".flame")];
    embers = svg.querySelector(".embers");
    starlight = svg.querySelector(".starlight");
    drift(0);
  }

  /* ---------- Movement ---------- */
  const mix = (a, b, t) => a + (b - a) * t;

  // At rest the bell hangs by the chest; rung, the arm carries it up and out as it swings.
  function pose(hand, now) {
    const { side, lift } = hand, since = now - hand.struck;
    const swing = since < 1.6 && !still.matches ? Math.sin(since * 19) * Math.exp(-since * 3.6) * 27 : 0;
    const x = side * mix(24, 41, lift), y = mix(-31, -67, lift);
    hand.arm.setAttribute("d", `M${side * 18}-39Q${n1(side * mix(36, 37, lift))} ${n1(mix(-17, -30, lift))} ${n1(x)} ${n1(y)}`);
    hand.held.setAttribute("transform", `translate(${n1(x)} ${n1(y)}) rotate(${n1(-side * (mix(2, 24, lift) + swing))})`);
  }
  function shine(hand) {
    hand.halo.setAttribute("opacity", n1(hand.glow * 10) / 10);
    hand.waves.setAttribute("opacity", n1(Math.max(0, hand.glow * 1.5 - 0.5) * 10) / 10);
  }

  // The slow life of the room: snow, firelight, breathing, a cat's tail.
  function drift(t) {
    const moving = !still.matches;
    let flakes = "";
    for (let i = 0; i < 18; i++) {
      const y = (i * 41.7 + (moving ? t * (9 + i % 5 * 2.6) : 0)) % 116 + 4, x = 6 + (i * 29.3 + (moving ? Math.sin(t * 0.7 + i) * 4 : 0) + 88) % 88;
      flakes += `M${n1(x)} ${n1(y)}h0`;
    }
    snow.setAttribute("d", flakes);
    starlight.setAttribute("opacity", n1(Math.min(1, 0.55 + energy * 0.12) * 10) / 10);
    if (!moving) return;
    flames.forEach((f, i) => f.setAttribute("transform", `scale(${n1((1 + Math.sin(t * (7 + i * 2.3) + i) * 0.06) * 100) / 100} ${n1((1 + Math.sin(t * (9.7 + i * 3.1) + i * 2) * 0.13) * 100) / 100})`));
    embers.setAttribute("opacity", n1((0.8 + Math.sin(t * 8.3) * 0.1 + Math.sin(t * 13.1) * 0.08) * 100) / 100);
    tail.setAttribute("d", `M14-5C24-4 ${n1(22 + Math.sin(t * 1.3) * 4)} 12 ${n1(17 + Math.sin(t * 1.3) * 7)} 18`);
    // A bulb or two flickers by itself, as old strings of lights do.
    if (Math.random() < 0.35) { const b = bulbs[Math.floor(Math.random() * bulbs.length)]; b.glow = Math.max(b.glow, 0.45); }
    seats.forEach((seat, i) => {
      seat.lean = Math.sin(t * 1.15 + i * 1.7) * 1.1;
      if (t > seat.blink) {
        const shut = t < seat.blink + 0.13;
        seat.eyes.setAttribute("transform", shut ? "translate(0 -61.2) scale(1 .1)" : "");
        if (!shut) seat.blink = t + 2.2 + Math.random() * 4;
      }
      sit(seat);
    });
  }
  function sit(seat) {
    seat.body.setAttribute("transform", `rotate(${n1(seat.lean * 10) / 10})`);
    seat.head.setAttribute("transform", `translate(0 ${n1(seat.nod * 3)}) rotate(${n1(seat.lean + seat.nod * seat.nodSide * 5)} 0 -52)`);
  }

  function step(ms) {
    looping = onStage;
    if (!looping) return;
    requestAnimationFrame(step);
    const now = ms / 1000, dt = Math.min(0.1, now - last);
    // Smooth while bells are moving, unhurried while they are not, and half as often on a
    // phone, where drawing and sound share a small processor: the sound comes first.
    if (dt < (energy > 0.02 ? small.matches ? 0.03 : 0.014 : 0.066)) return;
    last = now;
    energy = 0;
    const fade = Math.exp(-dt * 2.6), dim = Math.exp(-dt * 1.9);
    for (const seat of seats) {
      let rung = false;
      for (const hand of seat.hands) {
        const goal = now < hand.up && !still.matches ? 1 : 0;
        if (hand.lift < 0.004 && !goal && hand.glow < 0.02) {
          if (hand.lift || hand.glow) { hand.lift = hand.glow = 0; pose(hand, now); shine(hand); }
          continue;
        }
        hand.lift += (goal - hand.lift) * (1 - Math.exp(-dt * (goal ? 17 : 5)));
        hand.glow *= fade;
        energy += hand.lift + hand.glow;
        rung ||= now - hand.struck < 0.6;
        pose(hand, now);
        shine(hand);
      }
      seat.g.classList.toggle("rung", rung);
      if (seat.nod) {
        seat.nod = seat.nod < 0.02 ? 0 : seat.nod * Math.exp(-dt * 6);
        sit(seat);
      }
      if (seat.spoke) {
        const left = seat.spoke - now;
        seat.says.setAttribute("opacity", n1(Math.max(0, Math.min(1, left * 4)) * 10) / 10);
        if (left <= 0) seat.spoke = 0; else energy += 0.1;
      }
    }
    for (const b of bulbs) {
      if (!b.glow) continue;
      b.glow = b.glow < 0.02 ? 0 : b.glow * dim;
      b.halo.setAttribute("opacity", n1((0.4 + b.glow * 0.6) * 100) / 100);
      b.halo.setAttribute("r", n1(11 + b.glow * 14));
    }
    if (now - ambient > 0.066) { ambient = now; drift(now); }
  }
  function wake() {
    if (looping || !onStage) return;
    looping = true;
    requestAnimationFrame(step);
  }

  const handOf = midi => {
    const i = ringerOf(midi), r = RINGERS[i];
    return [seats[i], seats[i]?.hands[midi - r.from < (r.to - r.from + 1) / 2 ? 0 : 1]];
  };

  return {
    RINGERS,
    mount(el, tapped) {
      host = el;
      onTap = tapped;
      svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.id = "parlour";
      svg.setAttribute("role", "group");
      svg.setAttribute("aria-label", "Seven handbell ringers in front of a Christmas tree. Choose a ringer to ring a bell.");
      host.replaceChildren(svg);
      draw();
      new ResizeObserver(draw).observe(host);
      // Nobody is watching once the scene has scrolled away, so it stops.
      new IntersectionObserver(([seen]) => { onStage = seen.isIntersecting; wake(); }).observe(host);
      wake();
    },
    // Raise the bell just before it is due, so that it arrives on the beat.
    lift(midi, lead) {
      const [, hand] = handOf(midi);
      if (hand) hand.up = Math.max(hand.up, performance.now() / 1000 + lead + 0.16);
    },
    ring(midi, vel = 0.8) {
      const [seat, hand] = handOf(midi), now = performance.now() / 1000;
      if (!hand) return;
      hand.up = Math.max(hand.up, now + 0.16);
      hand.struck = now;
      hand.glow = Math.min(1, 0.45 + vel * 0.55);
      if (!still.matches) seat.nod = Math.max(seat.nod, vel);
      seat.nodSide = hand.side;
      seat.g.classList.add("rung");
      energy = Math.max(energy, 1);
      const bulb = bulbs[midi - LOW];
      if (bulb) bulb.glow = 1;
    },
    // Show which bell a tap has rung.
    say(midi) {
      const [seat] = handOf(midi);
      seat.says.querySelector("text").textContent = Arranger.name(midi);
      seat.spoke = performance.now() / 1000 + 1.1;
      energy = Math.max(energy, 1);
    },
    hush() {
      for (const seat of seats) {
        seat.g.classList.remove("rung");
        for (const hand of seat.hands) { hand.up = 0; hand.struck = -9; hand.glow *= 0.3; }
      }
    }
  };
})();
