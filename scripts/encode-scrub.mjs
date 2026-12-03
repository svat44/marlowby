// Makes the homepage story's opening footage (scrubbed by scroll) small enough to start fast.
// Usage: node scripts/encode-scrub.mjs
//
// The original is kept in assets-src/media/ (not in git) the first time this runs, and every run starts
// from it. Keyframes every 6 frames and no B-frames, so seeking to any scroll position stays quick.
import { execFileSync } from 'node:child_process'
import { copyFileSync, existsSync, mkdirSync, statSync } from 'node:fs'
import ffmpeg from 'ffmpeg-static'

const SRC = 'assets-src/media/nyc-scrub.mp4'
const OUT = 'public/media'

mkdirSync('assets-src/media', { recursive: true })
if (!existsSync(SRC)) copyFileSync(`${OUT}/nyc-scrub.mp4`, SRC)

const kb = (path) => `${Math.round(statSync(path).size / 1024)} KB`

/** Desktop and tablet, then a lighter one for phones. */
const SIZES = [
  { name: 'nyc-scrub.mp4', width: 960, rate: '1500k' },
  { name: 'nyc-scrub-small.mp4', width: 640, rate: '800k' },
]

for (const { name, width, rate } of SIZES) {
  const target = `${OUT}/${name}`
  execFileSync(ffmpeg, [
    '-hide_banner', '-loglevel', 'error', '-y', '-i', SRC, '-an',
    '-vf', `scale=${width}:-2:flags=lanczos`,
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '24', '-maxrate', rate, '-bufsize', rate.replace('k', '') * 2 + 'k',
    '-g', '6', '-bf', '0', '-pix_fmt', 'yuv420p', '-movflags', '+faststart',
    target,
  ], { stdio: 'inherit' })
  console.log(`${name}: ${kb(SRC)} -> ${kb(target)}`)
}
