import sharp from "sharp"
import { readFile, mkdir, copyFile } from "node:fs/promises"
const manifest = JSON.parse(await readFile(new URL("./city-product-manifest.json", import.meta.url), "utf8"))
await mkdir("public/media/products", { recursive: true })
await mkdir("assets-src/editorial", { recursive: true })
for (const { slug, source } of manifest) {
  await copyFile(source, `assets-src/editorial/${slug}-products.png`)
  const { width, height } = await sharp(source).metadata()
  const w = Math.floor(width / 2), h = Math.floor(height / 2)
  for (let i = 0; i < 4; i++) {
    await sharp(source).extract({ left: (i % 2) * w, top: Math.floor(i / 2) * h, width: w, height: h })
      .webp({ quality: 96, alphaQuality: 100, effort: 6 }).toFile(`public/media/products/${slug}-${i + 1}.webp`)
  }
  console.log(`${slug}: four ${w}×${h} transparent products`)
}
