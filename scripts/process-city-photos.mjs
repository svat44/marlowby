// Turns the city photos (assets-src/city-photos/*.jpg, downloaded from Wikimedia Commons; see docs/CREDITS.md)
// into the site's copies: WebP at 480, 960 and 1600px wide in public/media/cities/, metadata stripped.
// Usage: node scripts/process-city-photos.mjs
import { mkdirSync, readdirSync, statSync } from 'node:fs'
import sharp from 'sharp'

const SRC = 'assets-src/city-photos'
const OUT = 'public/media/cities'
const WIDTHS = [480, 960, 1600]

mkdirSync(OUT, { recursive: true })
let total = 0
for (const file of readdirSync(SRC).filter((f) => f.endsWith('.jpg')).sort()) {
  const name = file.replace(/\.jpg$/, '')
  for (const width of WIDTHS) {
    const target = `${OUT}/${name}-${width}.webp`
    await sharp(`${SRC}/${file}`).resize({ width }).webp({ quality: 78, effort: 6 }).toFile(target)
    total += statSync(target).size
  }
}
console.log(`Wrote ${OUT} (${Math.round(total / 1024)} KB in all)`)
