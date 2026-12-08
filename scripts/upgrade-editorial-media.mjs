// Native source media -> sharper website variants. No artificial upscaling.
// Commons originals and licenses: docs/CREDITS.md.
import { mkdir, copyFile, writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import sharp from 'sharp'

const photos = {
  chicago: 'https://upload.wikimedia.org/wikipedia/commons/6/64/Chicago_at_Dusk.jpg',
  'new-orleans': 'https://upload.wikimedia.org/wikipedia/commons/f/f6/Burgundy_St%2C_French_Quarter%2C_New_Orleans%2C_USA2.jpg',
  boston: 'https://upload.wikimedia.org/wikipedia/commons/6/67/Newbury_Street_Boston_May_2018.jpg',
  austin: 'https://upload.wikimedia.org/wikipedia/commons/2/28/6th_Street_historic_district_Austin%2C_Texas.jpg',
  seattle: 'https://upload.wikimedia.org/wikipedia/commons/6/6a/Pike_Place_Market_Seattle.jpg',
  'santa-fe': 'https://upload.wikimedia.org/wikipedia/commons/0/0e/Santa_Fe_downtown.jpg',
}
await mkdir('assets-src/city-photos', { recursive: true })
await mkdir('assets-src/editorial', { recursive: true })

if (process.argv[2]) {
  await copyFile(process.argv[2], 'assets-src/editorial/box-pair-v2.png')
  await sharp(process.argv[2]).webp({ quality: 98, alphaQuality: 100, effort: 6 }).toFile('public/media/editorial/box-pair-v2.webp')
}
for (const name of ['coffee', 'cup', 'map']) {
  if (existsSync(`public/media/unboxing/${name}-hd.webp`)) continue
  await sharp(`../backend/app/static/images/${name}.png`)
    .resize(1280, 1280, { fit: 'contain', withoutEnlargement: true, background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .webp({ quality: 96, alphaQuality: 100, effort: 6 }).toFile(`public/media/unboxing/${name}-hd.webp`)
  console.log(`Prepared ${name}: 1280px transparent delivery canvas`)
}
for (const [name, url] of Object.entries(photos)) {
  if (existsSync(`public/media/cities/${name}-hd.webp`)) continue
  try {
  const response = await fetch(url, { headers: { 'User-Agent': 'MarlowbyStudentConcept/1.0 (image quality upgrade; Wikimedia attribution retained)' }, signal: AbortSignal.timeout(45000) })
  if (!response.ok) throw new Error(`${name}: HTTP ${response.status}; retry-after=${response.headers.get('retry-after')}`)
  const bytes = Buffer.from(await response.arrayBuffer())
  await writeFile(`assets-src/city-photos/${name}.jpg`, bytes)
  const info = await sharp(bytes).resize({ width: 3200, withoutEnlargement: true })
    .webp({ quality: 90, effort: 6 }).toFile(`public/media/cities/${name}-hd.webp`)
  console.log(`Prepared ${name}: ${info.width}×${info.height}, ${Math.round(info.size / 1024)} KB`)
  if (name === 'chicago') for (const width of [480, 960, 1600]) {
    await sharp(bytes).resize({ width }).webp({ quality: 92, effort: 6 }).toFile(`public/media/cities/chicago-${width}.webp`)
  }
  } catch (error) { console.error(error.message); process.exitCode = 1 }
}
