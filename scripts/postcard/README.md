# Vanguard canvas

This is a live Canvas 2D engraving, not a photograph, movie, or spectrum display. A single set of silver marks changes from the conductor’s horn arc to the flared mouth of a bell and the sweep of a white Aussie plume. The sections run trumpets, mellos, contras, euphoniums, baritones. The red mark is the second mello from the right; headcounts are illustrative.

**Sound.** The optional preview excerpt is the actual 2009 Santa Clara Vanguard performance of _Simple Gifts_, from the supplied file for [Brian Bentley’s clip](https://www.youtube.com/watch?v=UznoFAuOBNg). Permission for the public preview was confirmed; confirm the permanent soundtrack before releasing to production. The source MP3 is not checked in. The edit uses 3.0–71.4s, with a 400 ms tail-to-head crossfade; the resulting loop is exactly 68s. There is no added music or YouTube player. See [public credits](../../public/postcards/credits.txt).

**Picture.** The edited audio is analyzed offline at 12 samples/second. A relative loudness envelope controls the width of the engraving, a continuity-weighted harmonic pitch estimate steers the melodic glint, and positive spectral changes accent the note attacks. In this polyphonic recording the pitch curve is an upper-brass contour, not an isolated mellophone part. The long camera gestures are composed; the smaller phrasing is measured, not randomized. When muted, a silent clock reads the same cues without requesting audio. Once unmuted, the recording’s playhead drives the canvas, including pauses, seeks and loops.

**Cost and access.** Drawing code and cues load on demand when the visible canvas can play. Drawing is outside React, capped at 60 fps and 2× pixel density, and stops when paused, offscreen or in a background tab. With reduced motion, a still plume replaces the canvas and sound remains optional. Data saver waits for a gesture. With JavaScript disabled, the card keeps its print and a normal audio link.

## Reproduce the assets

With the repository’s Node dependencies and ffmpeg/ffprobe installed:

```sh
node scripts/postcard/prepare.mjs "/path/to/2009 Santa Clara Vanguard Brass Simple Gifts.mp3"
CHROME_CHANNEL=chrome node scripts/postcard/posters.mjs
```

The first command makes the excerpt and its cue table. The second draws the static responsive prints from the same canvas geometry, using local Chrome (omit the channel for Playwright Chromium). Neither runs during a normal site build.
