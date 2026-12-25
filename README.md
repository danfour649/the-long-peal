# The Christmas Handbells

**🔔 Live site: [christmas-handbells.vercel.app](https://christmas-handbells.vercel.app)**

**Our fork of [The Long Peal](https://github.com/willh258-stack/the-long-peal)** — the original implementation is at [github.com/willh258-stack/the-long-peal](https://github.com/willh258-stack/the-long-peal), live at [willh258-stack.github.io/the-long-peal](https://willh258-stack.github.io/the-long-peal/). This fork's source is here, and its live site is the one above; the site in turn links back to both repos.

The original rings every possible order of twelve tower bells — 479,001,600 changes, Christmas Day 2026 to Christmas Day 2064. Beautiful, but nobody can hum it.

This version teaches the bells tunes instead: **a handbell orchestra that performs actual Christmas songs.**

## What's on the site

- 37 tuned handbells (C3–C6), cast in the browser from handbell partials: a clear strike pitch, a quieter hum, harmonic upper tones, and a short clapper. Low bells ring longer; fast notes are damped. No recordings.
- A full concert of **10 carols**, playable straight through (~7 minutes) or one at a time, with the words shown line by line as they're rung, chord pads under the melody, stereo placement across the choir, and every bell lighting and swinging as it strikes.
- Tap any bell to ring it yourself.

## The songs — all old, all public domain, no licence needed

Every carol is traditional or was published before 1900, so tunes and words are in the public domain:

| Carol | Origin |
|---|---|
| God Rest Ye Merry, Gentlemen | Traditional English, printed 1833 |
| The First Noël | Traditional, printed 1823 |
| Deck the Halls | Welsh tune, 16th c.; words 1862 |
| O Come, All Ye Faithful | John Francis Wade, c. 1743 |
| Angels We Have Heard on High | Traditional French; English trans. 1862 |
| Joy to the World | Watts 1719 / Mason after Handel, 1839 |
| Hark! The Herald Angels Sing | Wesley 1739 / Mendelssohn 1840 |
| Silent Night | Mohr 1816 / Gruber 1818 |
| We Three Kings | John Henry Hopkins Jr., 1857 |
| Jingle Bells | James Lord Pierpont, 1857 |

Anything still in copyright was deliberately left off (e.g. *Carol of the Bells*, whose English words date from 1947). The arrangements on the site are released to the public domain along with the songs.

## Building it

`index.html` is one self-contained file. To rebuild it from `src/`, run:

```
python3 build.py
```

That inlines the Radley fonts, the handbell foundry (`src/handbells.js`) and the concert engine (`src/concert.js`) into `src/page.html` and writes `index.html`.

## Checking the build

After rebuilding, run these checks with Node.js 22.4 or newer.

```
node check/audio_check.mjs
node check/browser_check.mjs
```

The browser check serves the local `index.html` on a temporary loopback port and launches headless Chromium or Google Chrome. Set `CHROME_BIN` to the browser executable if it is installed elsewhere.

## Credit & licence

- Original project: [willh258-stack/the-long-peal](https://github.com/willh258-stack/the-long-peal) — "Made by Claude, Anthropic's AI, when told to make whatever it liked over Christmas 2026." The `check/` program and the idea of casting bells from partials come from there. The handbell voicing on this site is its own foundry.
- Lettering is [Radley](https://fonts.google.com/specimen/Radley) by Vernon Adams, under the SIL Open Font License 1.1 (`OFL.txt`).
- The carols and these arrangements of them: public domain.
