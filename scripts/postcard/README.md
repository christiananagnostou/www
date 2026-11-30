# The long way home

An original, AI-assisted eight-bar brass study in concert E-flat. The first-mellophone part leads; the trumpet answers. The new notes, rhythms, harmonies and mix are in `score.mjs` and `brass.mjs`. No audio from the 2009 SCV performance is sampled, distributed, or required to regenerate the piece. Its sustained ensemble sound was a listening and tonal-balance reference, not a source of notes.

The modeled mello combines the body of an F horn with the attack of a trumpet. These are individually sampled notes, **not** a recording of Christian or Vanguard playing. The acoustic instruments come from Versilian Studios’ [VSCO 2 Community Edition](https://versilian-studios.com/vsco-community/) (CC0). The image and stereo mix share one seating chart: trumpets, mellos, contras, euphoniums, baritones, left to right as the conductor sees them.

## Picture score

| Beat | Arrival                                                                                                                                                                       |
| ---- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 0    | The horn arc. The amber bell is Christian’s first-mello position: second from the right in the left-middle mello section. The figures are an impression, not a season roster. |
| 4    | The first full chord brings the silver Yamaha YMP-204M into profile: level leadpipe, three pistons, nested slides and an edge-on bell.                                        |
| 10   | Its tubing opens into a Greek colonnade.                                                                                                                                      |
| 16   | A gravel bike on the Bay levee. The Dumbarton Bridge is a low girder deck on pairs of piers. The wheel turns while the far shore barely shifts.                               |
| 25   | The rising line settles among the redwoods of the Santa Cruz Mountains; the last chord leaves them standing.                                                                  |

Changes begin just before each arrival. Melodic pitch sets the camera’s eyeline; the ensemble’s written swells shape light and depth. Nothing is driven by FFT bars or a frame loop on the website. The columns and grove reuse the point map from the [earlier grove study](https://github.com/christiananagnostou/www/blob/05bf4528def1edf091e6afe678c36423256ac6aa/components/Home/grove/keyframes.png); the other plates are drawn here.

The instrument is an original drawing based on [the Yamaha profile Christian supplied](https://usa.yamaha.com/files/ymp-204m_540x540_tcm152-1654170.jpg). The photograph is not bundled. [Vanguard rehearsal recollections](https://scv50th.wordpress.com/page/4/) informed the setting; the seating comes from Christian, not a universal DCI chart. The ride draws on the [Dumbarton Bridge](https://mtc.ca.gov/operations/programs-projects/bridges/dumbarton-bridge) and [Bay refuge levees](https://www.fws.gov/refuge/don-edwards-san-francisco-bay/visit-us/trails).

## Render locally

Use the repository’s Node dependencies, ffmpeg with H.264/AAC, and a local copy of the [VSCO CE WAV library at 4403009](https://github.com/sgossner/VSCO-2-CE/tree/440300901dfe9275fd84e0b7763af1f8443ae62e). Pass the directory containing `Brass/`:

```sh
node scripts/postcard/render.mjs /path/to/VSCO-2-CE
```

This writes the poster, scored MP4, and audio-only M4A to `public/postcards/`. The film muxes the same AAC packets as the audio-only edition. The sample bank stays outside the repository. Neither development builds nor CI render or fetch any media.
