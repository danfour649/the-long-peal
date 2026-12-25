/* The ten tunes as printed elsewhere, in ABC, so the scores in src/carols.js are
   checked against something other than themselves. Melody lines only; every tune is
   in the public domain. Keys differ from ours on purpose: the check compares
   intervals and rhythm, not absolute pitch.
   Sources: Open Hymnal Project 2026.11 (God Rest, First Noel, O Come, Angels, Joy,
   Hark, Silent Night); English Wikipedia, "We Three Kings"; hymnkey.com, "Deck the
   Halls"; John Chambers' ABC collection, "Jingle Bells".
   Where a source prints a pickup that only later verses sing, it is left out.
   `unit` is how many of our beats one ABC unit note lasts. */
export const TUNES = {
  "God Rest Ye Merry, Gentlemen": { key: "G", unit: 1, abc: `
    E | E B B A | G F E D | E F G A | B3 E | E B B A | G F E D | E F G A | B3
    B | c A B c | d e B A | G E F G | A2 G A | B2 c B | B A G F | E2 G/F/ E | A2 G A | B c d e | B A G F | E3` },
  "The First Noël": { key: "D", unit: 1, abc: `
    F/E/ | D3/2 E/ F/G/ | A2 B/c/ | d c B | A2 B/c/ | d c B | A B c | d A G | F2
    F/E/ | D3/2 E/ F/G/ | A2 B/c/ | d c B | A2 B/c/ | d c B | A B c | d A G | F2
    F/E/ | D3/2 E/ F/G/ | A2 d/c/ | B2 B | A3 | d c B | A B c | d A G | F2` },
  "Deck the Halls": { key: "G", unit: 0.5, abc: `
    d3 c B2 A2 | G2 A2 B2 G2 | A B c A B3 A | G2 F2 G4 | d3 c B2 A2 | G2 A2 B2 G2 | A B c A B3 A | G2 F2 G4 |
    A3 B c2 A2 | B3 c d2 A2 | B ^c d2 e f g2 | f2 e2 d4 | d3 c B2 A2 | G2 A2 B2 G2 | e e e e d3 c | B2 A2 G4` },
  "O Come, All Ye Faithful": { key: "G", unit: 1, abc: `
    G | G2 D G | A2 D2 | B A B c | B2 A2 | G2 F E | F G A B | F2 E3/2 D/ | D4 | d2 c B | c2 B2 | A B G A | F3/2 E/ D
    G | G F G A | G2 D B | B A B c | B2 A B | c B A G | F2 G c | B2 A3/2 G/ | G3` },
  "Angels We Have Heard on High": { key: "F", unit: 1, abc: `
    A A A c | c3/2 B/ A2 | A G A c | A3/2 G/ F2 | A A A c | c3/2 B/ A2 | A G A c | A3/2 G/ F2 |
    c2 d/c/B/A/ | B2 c/B/A/G/ | A2 B/A/G/F/ | G3/2 C/ C2 | F G A B | A2 G2 |
    c2 d/c/B/A/ | B2 c/B/A/G/ | A2 B/A/G/F/ | G3/2 C/ C2 | F G A B | A2 G2 | F4` },
  "Joy to the World": { key: "D", unit: 1, abc: `
    d c3/4 B// | A3/2 G/ | F E | D3/2 A/ | B3/2 B/ | c3/2 c/ | d3/2
    d/ | d/c/ B/A/ | A3/4 G// F/ d/ | d/c/ B/A/ | A3/4 G// F/ F/ | F/F/ F/F//G// | A3/2
    G//F// | E/E/ E/E//F// | G3/2 F//E// | D/ d B/ | A3/4 G// F/ G/ | F E | D2` },
  "Hark! The Herald Angels Sing": { key: "F", unit: 1, abc: `
    C F F3/2 E/ | F A A G | c c c3/2 B/ | A G A2 | C F F3/2 E/ | F A A G | c G G3/2 E/ | E D C2 |
    c c c F | B A A G | c c c F | B A A G | d d d c | B A B2 | G A/B/ c3/2 F/ | F G A2 |
    d3/2 d/ d c | B A B2 | G A/B/ c3/2 F/ | F G F2` },
  "Silent Night": { key: "Bb", unit: 2, abc: `
    F3/4 G// F/ D3/2 | F3/4 G// F/ D3/2 | c c/ A3/2 | B B/ F3/2 | G G/ B3/4 A// G/ | F3/4 G// F/ D3/2 |
    G G/ B3/4 A// G/ | F3/4 G// F/ D3/2 | c c/ e3/4 c// A/ | B3/2 d3/2 | B/F/ D/ F3/4 E// C/ | B,3` },
  "We Three Kings": { key: "G", unit: 1, abc: `
    B2 A | G2 E | F G F | E3 | B2 A | G2 E | F G F | E3 | G2 G | A2 A | B2 B | d c B | A B A | G2 F | E3 | F2 A |
    G2 G | G2 D | G2 E | G3 | G2 G | G2 D | G2 E | G3 | G2 G | A2 B | c2 B | A2 B | G2 G | G2 D | G2 E | G3` },
  "Jingle Bells": { key: "F", unit: 1, abc: `
    C A G F | C3 C/C/ | C A G F | D4 | D B A G | E4 | d c B G | A4 |
    C A G F | C4 | C A G F | D3 D | D B A G | c c c c | d c B G | F4 |
    A A A2 | A A A2 | A c F3/2 G/ | A4 | B B B3/2 B/ | B A A A/A/ | A G G A | G2 c2 |
    A A A2 | A A A2 | A c F3/2 G/ | A4 | B B B3/2 B/ | B A A A/A/ | c c B G | F4` }
};

const SHARPS = { G: "F", D: "FC", F: "", Bb: "" }, FLATS = { F: "B", Bb: "BE" };

/* Just enough ABC: notes, ^ accidentals, octave marks, lengths, barlines. */
export function readAbc({ key, unit, abc }) {
  const out = [];
  for (const [, acc, letter, marks, len] of abc.matchAll(/(\^?)([A-Ga-g])([,']*)(\d*\/*\d*)/g)) {
    const up = letter.toUpperCase();
    let midi = { C: 60, D: 62, E: 64, F: 65, G: 67, A: 69, B: 71 }[up] + (letter === up ? 0 : 12);
    for (const m of marks) midi += m === "," ? -12 : 12;
    if (acc || SHARPS[key].includes(up)) midi++;
    else if ((FLATS[key] || "").includes(up)) midi--;
    const m = /^(\d*)(\/*)(\d*)$/.exec(len);
    const beats = (m[1] ? +m[1] : 1) / (m[3] ? +m[3] : 2 ** m[2].length);
    out.push({ midi, len: beats * unit });
  }
  return out;
}
