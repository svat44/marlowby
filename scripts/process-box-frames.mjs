// Turns the box studio's frames (assets-src/box-frames/*.png, see src/dev/BoxStudio.tsx) into the site's
// box pictures: WebP at 480px and 960px wide in public/media/box/.
// Usage: node scripts/process-box-frames.mjs
import { mkdirSync, readdirSync, statSync } from 'node:fs'
import sharp from 'sharp'

const SRC = 'assets-src/box-frames'
const OUT = 'public/media/box'
const WIDTHS = [480, 960]

mkdirSync(OUT, { recursive: true })
let total = 0
for (const file of readdirSync(SRC).filter((f) => f.endsWith('.png')).sort()) {
  const name = file.replace(/\.png$/, '')
  for (const width of WIDTHS) {
    const target = `${OUT}/${name}-${width}.webp`
    await sharp(`${SRC}/${file}`).resize({ width }).webp({ quality: 80, alphaQuality: 90, effort: 6 }).toFile(target)
    total += statSync(target).size
  }
}
console.log(`Wrote ${OUT} (${Math.round(total / 1024)} KB in all)`)
