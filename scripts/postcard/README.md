# Horn arc film

A 24-second continuous camera move through a small, pointillist set. The camera starts on the horn arc, follows the silver bell to the player’s brow and white plume, clears the shoulder, and finds a gravel bike on a sunlit Bay levee. It returns to its exact starting point and velocity. There are no cuts, dissolves, duplicated endpoint frames, or layers to animate in the browser.

## Picture

- `arc.mjs` is the source for both the picture and the stereo seating. From the conductor’s left: trumpets, mellophones, contras, euphoniums, baritones. The warm bell marks Christian’s seat, second from the right in the mello section. Section counts are illustrative.
- `marcher.mjs` builds the figures from seeded ink marks: a low, sloped Aussie brim, pinned-up side, curved white feather, and a forward-bell silver mellophone with three piston valves and wrapped slides. The camera can move around these objects. Reference: [2009 field photographs](https://marching.com/photos/2009-dci-world-championship-quarterfinals-photos/), [2010](https://marching.com/photos/2010-dci-world-championship-quarterfinals-photos/index2.php), [2011](https://marching.com/photos/2011-dci-championships-photos-world-class/), and the [Yamaha YMP-204M](https://usa.yamaha.com/files/ymp-204m_540x540_tcm152-1654170.jpg). No photographs are embedded or distributed.
- `shore.mjs` sets the arc and bicycle in an imagined landscape: [Bay refuge levees](https://www.fws.gov/refuge/don-edwards-san-francisco-bay/visit-us/trails), the low girder deck of the [Dumbarton Bridge](https://mtc.ca.gov/operations/programs-projects/bridges/dumbarton-bridge), a few coast redwoods and a small colonnade. It is not a geographic reconstruction.
- `camera.mjs` defines one closed dolly track in metres; `scenes.mjs` handles perspective, occlusion, silver reflections, shallow focus and a little wind in the plume. The lighting and feather motion are periodic too. The renderer oversamples the final 384 × 240 print at 480 × 300.

## Playback and sound

The browser plays one silent, fast-start H.264 file at 30 fps, only while visible. The opening poster matches the first frame. Reduced motion instead gets a still of the horn and Aussie; data saver waits for a gesture. Audio is independent: no request before unmuting, and people who prefer reduced motion can still listen. Nothing in the set, renderer or score enters the client bundle.

The optional audio is the existing original eight-bar study in concert E-flat. The first mello leads and a trumpet answers. The mello blends sampled F horn and trumpet; it is **not** a recording of Christian or Vanguard. Each note uses Versilian Studios’ [VSCO 2 Community Edition](https://versilian-studios.com/vsco-community/) (CC0). No audio from the 2009 performance is sampled or distributed. The current track can be replaced without re-rendering the picture.

## Render locally

With the repository’s Node dependencies and ffmpeg (H.264), regenerate just the poster and silent film:

```sh
node scripts/postcard/render.mjs
```

To also regenerate the optional AAC track, pass a local directory containing `Brass/` from the [pinned VSCO CE library](https://github.com/sgossner/VSCO-2-CE/tree/440300901dfe9275fd84e0b7763af1f8443ae62e):

```sh
node scripts/postcard/render.mjs /path/to/VSCO-2-CE
```

Outputs live in `public/postcards/`. Builds and CI do not fetch samples or render media.
