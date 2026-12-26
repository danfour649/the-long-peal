# The Christmas Handbells

**🔔 Live site: [christmasbells.ca](https://christmasbells.ca)** (also at [christmas-handbells.vercel.app](https://christmas-handbells.vercel.app))

**Our fork of [The Long Peal](https://github.com/willh258-stack/the-long-peal)** — the original implementation is at [github.com/willh258-stack/the-long-peal](https://github.com/willh258-stack/the-long-peal), live at [willh258-stack.github.io/the-long-peal](https://willh258-stack.github.io/the-long-peal/). This fork's source is here, and its live site is the one above; the site in turn links back to both repos.

The original rings every possible order of twelve tower bells — 479,001,600 changes, Christmas Day 2026 to Christmas Day 2064. Beautiful, but nobody can hum it.

This version teaches the bells tunes instead: **a handbell orchestra that performs actual Christmas songs.**

## What's on the site

- 37 tuned handbells (C3–C6), cast in the browser the way real handbells are tuned: a clear fundamental, a second mode a twelfth above it, and the octave the ringing rim radiates by itself. There is no church-bell hum or minor third, so major chords ring sweetly. Harder strikes are brighter, low bells ring longer, and each bell is damped before it can blur the next chord. No recordings.
- A full concert of **10 carols**, playable straight through (~11 minutes) or one at a time, with the words shown line by line as they're rung. Twelve ringers in Santa hats stand behind a candlelit parlour table with a nativity, shortbread and cider. Their gloved hands do the ringing: each hand dips just before its note, swings the bell up and out with a snap of the wrist on the beat, and brings it round to rest. All thirty-seven bells also stand along the tartan below for tapping, sized to their pitch, bass on the left (on a phone, set out like a keyboard).
- Our own four-part settings: real chord progressions under the true tunes, with textures that change as a carol goes on (a few bells alone, running figures, waltz, march, full choir), introductions, second verses, and a broadening at the end.
- An old-school tree with **thirty-seven lights, one for each bell**. Each glows when its bell is rung, low notes at the bottom and high notes under the star.
- Tap a bell to ring that pitch, or tap a ringer to cycle through the bells in their care. All thirty-seven are also there as ordinary buttons for screen readers and the keyboard (one tab stop, then the arrow keys).
- Made for phones first: the scene, the words and the Play button share the first screen, upright or on its side. Held upright, the choir stands in two rows, so every hand is big enough to watch. The screen is kept awake while the bells ring. Leaving the page on a phone fades and pauses the choir, so the bells do not crackle as they die away, and coming back carries on from the same beat. On a computer the concert plays on behind other tabs.

## The songs — all old, all public domain, no licence needed

Every carol is traditional or was published before 1900, so tunes and words are in the public domain:

| Carol | Origin |
|---|---|
| God Rest Ye Merry, Gentlemen | Traditional English, printed 1833 |
| The First Noël | Traditional, printed 1823 |
| Deck the Halls | Welsh tune, 16th c.; words 1862 |
| O Come, All Ye Faithful | John Francis Wade, c. 1743; English words by Frederick Oakeley, 1841 |
| Angels We Have Heard on High | Traditional French; English trans. 1862 |
| Joy to the World | Watts 1719 / Mason after Handel, 1839 |
| Hark! The Herald Angels Sing | Wesley 1739 / Mendelssohn 1840 |
| Silent Night | Mohr 1816 / Gruber 1818; English words by John Freeman Young, 1859 |
| We Three Kings | John Henry Hopkins Jr., 1857 |
| Jingle Bells | James Lord Pierpont, 1857 |

Anything still in copyright was deliberately left off (e.g. *Carol of the Bells*, whose English words date from 1947). The arrangements on the site are released to the public domain along with the songs.

## Building it

`index.html` is one self-contained file. To rebuild it from `src/`, run:

```
python3 build.py
```

That inlines the Radley fonts, the WebP artwork from `src/art/` and these scripts into `src/page.html` and writes `index.html`:

| File | What it holds |
|---|---|
| `src/handbells.js` | The foundry: casts the 37 bells and the hall |
| `src/carols.js` | The scores: tune, harmony, words and running order of each carol |
| `src/arranger.js` | Voices the harmony, picks the textures, and decides when each bell is struck and damped |
| `src/choir.js` | Moves the ringers' twenty-four hands, gives each note to a hand, sets out all 37 bells and lights the tree on the beat |
| `src/concert.js` | Plays the result on the audio clock and runs the page |

The scene is generated artwork. In `src/art/`, `choir.webp` (wide) and `choir-upright.webp` (two rows) are the still pictures with the ringers' hands taken out. `hands.webp` holds those hands, cut from the same artwork, plus the stable roof and cider jug that stand in front of them; the browser draws the hands back in place and moves them. `handbell.webp` is the bell that stands along the tartan. The picture is never stretched. Reduced motion keeps the hands still and uses light to show the notes.

`share.jpg` is the picture shown when the site is linked to, a still of the same scene.

## Checking the build

After rebuilding, run these checks with Node.js 22.4 or newer.

```
node check/score_check.mjs
node check/audio_check.mjs
node check/browser_check.mjs
```

- `score_check` compares every tune, note for note and beat for beat, with an independent published score (`check/tunes.mjs` lists the sources). It also counts every bar and looks for clashing notes, missing thirds and parallel fifths.
- `audio_check` casts all 37 bells and checks pitch, level, decay and partials.
- `browser_check` plays the built page in Chrome: transport, layout on seven screen sizes, tap targets and lights, that the right ringer's hands (and nobody else's) move on each note, that no box is drawn round anyone, that the title stays clear of the ringers, leaving and returning on a phone, scheduling and the final stereo mix.

The browser check serves the local `index.html` on a temporary loopback port and launches headless Chromium or Google Chrome. Set `CHROME_BIN` to the browser executable if it is installed elsewhere.

## Credit & licence

- Original project: [willh258-stack/the-long-peal](https://github.com/willh258-stack/the-long-peal) — "Made by Claude, Anthropic's AI, when told to make whatever it liked over Christmas 2026." The `check/` program and the idea of casting bells from partials come from there. The handbell voicing on this site is its own foundry.
- Lettering is [Radley](https://fonts.google.com/specimen/Radley) by Vernon Adams, under the SIL Open Font License 1.1 (`OFL.txt`).
- The carols and these arrangements of them: public domain.
