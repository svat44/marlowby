// Makes the homepage's opening footage for slow playback: the full New York drone clip, smoothed from 25 to 50
// frames a second so it does not step when it plays at about two thirds of its filmed speed.
// Usage: node scripts/encode-play.mjs
//
// Starts from public/media/nyc-hero.mp4 (the 1080p original). Keyframes every 12 frames and no B-frames, so
// pausing and seeking to wherever the scroll pushes it to stays quick.
import { execFileSync } from 'node:child_process'
import { statSync } from 'node:fs'
import ffmpeg from 'ffmpeg-static'

const SRC = 'public/media/nyc-hero.mp4'
const OUT = 'public/media'

const kb = (path) => `${Math.round(statSync(path).size / 1024)} KB`

/** Desktop and tablet, then a lighter one for phones. */
const SIZES = [
  { name: 'nyc-play.mp4', width: 1280, rate: '3500k' },
  { name: 'nyc-play-small.mp4', width: 640, rate: '1100k' },
]

for (const { name, width, rate } of SIZES) {
  const target = `${OUT}/${name}`
  execFileSync(ffmpeg, [
    '-hide_banner', '-loglevel', 'error', '-y', '-i', SRC, '-an',
    '-vf', `scale=${width}:-2:flags=lanczos,minterpolate=fps=50:mi_mode=mci:mc_mode=aobmc:vsbmc=1`,
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '23', '-maxrate', rate, '-bufsize', rate.replace('k', '') * 2 + 'k',
    '-g', '12', '-bf', '0', '-pix_fmt', 'yuv420p', '-movflags', '+faststart',
    target,
  ], { stdio: 'inherit' })
  console.log(`${name}: ${kb(SRC)} -> ${kb(target)}`)
}
