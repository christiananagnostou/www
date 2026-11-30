# The Vanguard hornline

A 24-second moving photograph, not archival video or a portrait of an identified player. The lens travels along an actual Santa Clara Vanguard field formation, toward a silver bell, the low Aussie brim and the white plume, then back to the line. There are no other scenes.

## Photograph and treatment

**[“SCV 2009” by halfthinkery](https://www.flickr.com/photos/halfthinkery/3630639173), June 14, 2009.** Used under [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/). Changes: crop, monochrome print grade with red left on one sleeve, slight movement at the plume, and camera motion. Nothing was generated or substituted for the photographed people or instruments. The posture and brass geometry remain those of the original photograph.

`photograph.mjs` prepares the black-and-white print and a separate red channel keyed to the actual sleeve. It softens distant field texture once before resampling to avoid a shimmering lawn. `camera.mjs` gives the open-gate print a periodic optical path; fractional sampling keeps slow moves from stepping from pixel to pixel. The camera and plume return to the same position and velocity across the native loop. One 60 fps H.264 stream serves the upright desktop card and the wide phone/tablet strip; CSS crops both axes edge-to-edge. Stills and video carry the photographer, license and source in their metadata. [Public credits](../../public/postcards/credits.txt) also link from the Markdown homepage.

The moving film is silent, pauses offscreen or in hidden tabs, and never enters the JS bundle. Reduced motion gets a static portrait with optional sound; data saver waits for a gesture. The controls use the same square face as the homepage fitness filters with separate 44px interactive targets over the image.

## Sound

The optional audio is the existing, separate eight-bar brass study in concert E-flat. Its stereo arc is based on Christian’s seating: from the conductor’s left, trumpets, mellophones, contras, euphoniums, then baritones. The first-mello part is second from the right in its section. This is the score’s seating, **not** a roster or identification of anyone in the photograph. The notes use [VSCO 2 Community Edition](https://versilian-studios.com/vsco-community/) samples (CC0); no SCV performance recording is distributed.

## Render locally

Use the repository’s Node dependencies and ffmpeg with H.264. Download the [4288 × 2848 original](https://live.staticflickr.com/3349/3630639173_84b768d1c7_o.jpg) and pass its local path. The renderer verifies its SHA-256 before writing the film and posters. No normal build or test fetches it.

```sh
node scripts/postcard/render.mjs /path/to/3630639173_84b768d1c7_o.jpg
```

The photograph pass never changes the soundtrack. To explicitly regenerate only the AAC track, pass the directory containing `Brass/` from the [pinned VSCO CE library](https://github.com/sgossner/VSCO-2-CE/tree/440300901dfe9275fd84e0b7763af1f8443ae62e):

```sh
node scripts/postcard/render.mjs --audio /path/to/VSCO-2-CE
```
