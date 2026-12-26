# Embedding The Christmas Handbells

Anyone may embed the pocket handbell player. It is the same foundry and
arranger as [christmasbells.ca](https://christmasbells.ca/) — 37 handbells
synthesised live in the reader's browser, no recordings — in a compact card
with a carol picker, play/pause, the words line by line, and a link back to
the full concert.

Paste this where the player should appear:

```html
<iframe src="https://christmasbells.ca/embed.html"
        title="The Christmas Handbells — playable handbell choir"
        width="100%" height="330" loading="lazy"
        style="border:0;border-radius:14px;max-width:640px"
        allow="autoplay"></iframe>
```

Notes:

- The card is responsive and fills the iframe; 330 px tall suits most
  layouts (300–380 px all work).
- Sound starts only when the reader presses Play, as browsers require.
- Joy to the World, the first carol in the list, is the default pick.
- The embed is free to use; the carols are all public domain. A link back
  to christmasbells.ca is appreciated and built into the player.
