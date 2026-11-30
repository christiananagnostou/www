import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const source = process.argv[2]
if (!source) throw new Error('Pass the supplied 76-second SCV Simple Gifts MP3 (see README.md).')
const file = (path) => fileURLToPath(new URL(path, import.meta.url))
const audio = file('../../public/postcards/simple-gifts.m4a')
// Start just before the entrance, release before the crowd. Place the tail/head overlap
// at the END of the file so the final sample leads naturally into the first one.
const edit = [
  '[0:a]atrim=start=3:end=71.4,asetpts=PTS-STARTPTS,asplit=3[a][b][c]',
  '[a]atrim=start=0.4:end=68,asetpts=PTS-STARTPTS[body]',
  '[b]atrim=start=68,asetpts=PTS-STARTPTS[tail]',
  '[c]atrim=end=0.4,asetpts=PTS-STARTPTS[intro]',
  '[tail][intro]acrossfade=d=0.4:c1=qsin:c2=qsin[seam]',
  '[body][seam]concat=n=2:v=0:a=1,volume=0.85[out]',
].join(';')
execFileSync('ffmpeg', [
  '-y',
  '-v',
  'error',
  '-i',
  source,
  '-filter_complex',
  edit,
  '-map',
  '[out]',
  '-map_metadata',
  '-1',
  '-c:a',
  'aac',
  '-b:a',
  '104k',
  '-movflags',
  '+faststart',
  '-metadata',
  'artist=Santa Clara Vanguard brass',
  '-metadata',
  'title=Simple Gifts (2009) - preview loop',
  '-metadata',
  'comment=Source clip posted by Brian Bentley: https://www.youtube.com/watch?v=UznoFAuOBNg',
  audio,
])
execFileSync(process.execPath, [file('analyze.mjs'), audio, file('../../lib/home/vanguardCues.json')])
