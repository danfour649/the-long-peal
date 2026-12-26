# Embedding The Christmas Handbells

Anyone may embed the choir. The embed is not a separate player — it is the
top of [christmasbells.ca](https://christmasbells.ca/) itself: the parlour
choir, the concert button, the words line by line and the strip of 37
handbells, with the programme and everything below folded away. Same art,
same bells, same code as the front page.

Paste this where the choir should appear:

```html
<iframe src="https://christmasbells.ca/embed.html"
        title="The Christmas Handbells — the parlour choir"
        width="100%" height="700" loading="lazy"
        style="border:0;border-radius:14px;max-width:900px"
        allow="autoplay"></iframe>
```

Notes:

- The hero fills whatever height the iframe gives it; 650–750 px suits
  most layouts.
- Sound starts only when the reader presses Play the concert (or taps a
  bell), as browsers require.
- The concert opens with Joy to the World and plays all ten carols.
- The embed is free to use; the carols are all public domain.
