// Films the homepage's 3D story into short videos, so the page plays a video instead of drawing 3D live.
// Usage: npm run record-story            (both shapes)
//        npm run record-story -- wide    (only the 16:9 one; or "tall" for phones held upright)
//        npm run encode-story            (re-encode from frames already filmed)
//
// It starts the dev server, opens the scene at /__record-story in your installed Chrome (with the graphics card),
// steps it one frame at a time at the pace "Play the story" used to run at, and saves:
//   public/media/story/story-<shape>.mp4      the story, scrubbed by the scroll
//   public/media/story/poster-<shape>.webp    its first frame, shown before the video arrives
//   public/media/story/open-<box>-<shape>.webp and item-<box>-<item>-<shape>.webp
//                                              stills for the sample boxes at the end (open, and each item lifted)
// Raw frames are kept in assets-src/story-frames/ (outside the repository).
import { execFileSync } from 'node:child_process'
import { mkdirSync, rmSync, writeFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import ffmpeg from 'ffmpeg-static'
import { chromium } from 'playwright-core'
import { createServer } from 'vite'

const SHAPES = {
  wide: { width: 1920, height: 1080, out: [1920, 1080] },
  tall: { width: 1080, height: 1920, out: [1080, 1920] },
}
// `encode` re-makes the videos and stills from frames already filmed, without filming again
const encodeOnly = process.argv.includes('encode')
const only = process.argv.slice(2).find((a) => a in SHAPES)
const shapes = only ? [only] : Object.keys(SHAPES)
/** Frames per second of the finished video. */
const FPS = '24'

const CHROME = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
].find(existsSync)
if (!CHROME) throw new Error('Install Google Chrome to film the story.')

/** The scene's own clock advances at most this much per drawn frame, so its easing behaves as it does live. */
const STEP = 1 / 30
const BOXES = 3
const ITEMS = 4

const media = 'public/media/story'
mkdirSync(media, { recursive: true })

if (encodeOnly) {
  for (const name of shapes) encode(name, SHAPES[name], join('assets-src/story-frames', name))
  process.exit(0)
}

const server = await createServer({ server: { port: 5199, strictPort: true }, logLevel: 'error' })
await server.listen()
const browser = await chromium.launch({
  executablePath: CHROME,
  headless: true,
  args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=default', '--enable-webgl'],
})

try {
  for (const name of shapes) await film(name, SHAPES[name])
} finally {
  await browser.close()
  await server.close()
}

async function film(name, shape) {
  const frames = join('assets-src/story-frames', name)
  rmSync(frames, { recursive: true, force: true })
  mkdirSync(frames, { recursive: true })

  const page = await browser.newPage({ viewport: { width: shape.width, height: shape.height }, deviceScaleFactor: 1 })
  page.on('pageerror', (e) => console.error('page error:', e.message))
  await page.goto('http://localhost:5199/__record-story?quality=high')
  await page.waitForFunction(() => window.__story, null, { timeout: 120_000 })
  const gpu = await page.evaluate(() => {
    const gl = document.createElement('canvas').getContext('webgl')
    const info = gl.getExtension('WEBGL_debug_renderer_info')
    return info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : 'unknown'
  })
  console.log(`[${name}] drawing with: ${gpu}`)

  // Let the city, pictures and shaders arrive before the first frame counts. The clock barely moves meanwhile.
  let clock = 0
  for (let i = 0; i < 300; i++) {
    clock += 0.0001
    await page.evaluate((t) => window.__story.frame(t, 0, false), clock)
    await page.waitForTimeout(25)
  }

  // Live, the scene fades up from dark and makes its opening move while the footage is still on screen, so by the
  // time the footage hands over it is under way. Run that part before the first frame is kept.
  for (let i = 0; i < 4 / STEP; i++) {
    clock += STEP
    await page.evaluate((t) => window.__story.frame(t, 0, false), clock)
  }

  const plan = await page.evaluate(() => window.__story.plan)
  // the warm-up time is taken off, so the story starts at its own zero
  const start = clock
  const save = async (file, p) => {
    const url = await page.evaluate(([t, at]) => window.__story.frame(t, at, true), [clock, p])
    writeFileSync(file, Buffer.from(url.split(',')[1], 'base64'))
  }
  /** Runs the scene's clock on to `until`, a frame at a time, at story position p (or as the story goes). */
  const runTo = async (until, p) => {
    while (until - clock > STEP) {
      clock += STEP
      const at = p ?? (await page.evaluate((t) => window.__story.at(t), clock - start))
      await page.evaluate(([t, x]) => window.__story.frame(t, x, false), [clock, at])
    }
    clock = until
  }

  // the story itself
  for (let f = 0; f < plan.frames; f++) {
    const t = start + (f / (plan.frames - 1)) * plan.filmed
    await runTo(t)
    const p = await page.evaluate((s) => window.__story.at(s), t - start)
    await save(join(frames, `${String(f).padStart(4, '0')}.png`), p)
    if (f % 20 === 0) console.log(`[${name}] frame ${f + 1} of ${plan.frames}`)
  }

  // the sample boxes: each one opened, then each item in it lifted out
  const end = await page.evaluate((s) => window.__story.at(s), plan.played)
  for (let box = 0; box < BOXES; box++) {
    await page.evaluate((b) => window.__story.choose(b, null), box)
    await runTo(clock + 2.6, end)
    await save(join(frames, `open-${box}.png`), end)
    for (let item = 0; item < ITEMS; item++) {
      await page.evaluate(([b, i]) => window.__story.choose(b, i), [box, item])
      await runTo(clock + 1.4, end)
      await save(join(frames, `item-${box}-${item}.png`), end)
      await page.evaluate((b) => window.__story.choose(b, null), box)
      await runTo(clock + 0.8, end)
    }
    await page.evaluate(() => window.__story.choose(null, null))
    await runTo(clock + 2.2, end)
    console.log(`[${name}] box ${box + 1} of ${BOXES}`)
  }
  await page.close()
  encode(name, shape, frames)
}

function encode(name, shape, frames) {
  const [w, h] = shape.out
  const run = (args) => execFileSync(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-y', ...args], { stdio: 'inherit' })
  const scale = `scale=${w}:${h}:flags=lanczos`
  // full 1080p at 24 fps, high quality (the site runs from the demo laptop, so size matters less than look).
  // Every frame is a keyframe: the page jumps to a new frame on every scroll step, and a keyframe can be shown
  // straight away, without first decoding the frames before it. Only about a fifth bigger than a keyframe every 8.
  run([
    '-framerate', FPS, '-i', join(frames, '%04d.png'), '-vf', scale,
    '-c:v', 'libx264', '-preset', 'veryslow', '-tune', 'film', '-crf', '22', '-g', '1', '-keyint_min', '1', '-sc_threshold', '0',
    '-pix_fmt', 'yuv420p', '-movflags', '+faststart', join(media, `story-${name}.mp4`),
  ])
  const still = (from, to) => run(['-i', join(frames, from), '-vf', scale, '-c:v', 'libwebp', '-quality', '90', join(media, to)])
  still('0000.png', `poster-${name}.webp`)
  for (let box = 0; box < BOXES; box++) {
    still(`open-${box}.png`, `open-${box}-${name}.webp`)
    for (let item = 0; item < ITEMS; item++) still(`item-${box}-${item}.png`, `item-${box}-${item}-${name}.webp`)
  }
  console.log(`[${name}] saved to ${media}`)
}
