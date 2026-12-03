// Makes the homepage story's 3D models smaller to download, without changing names or structure.
// Usage: node scripts/optimize-models.mjs
//
// Originals are kept in assets-src/models/ (not in git) the first time this runs, and every run starts
// from them, so it is safe to run again. Geometry is NOT quantized: the site's code moves vertices
// around directly (lib/model.ts), which quantized data would break. Meshopt's float-preserving
// "filter" mode is used instead.
import { copyFileSync, existsSync, mkdirSync, statSync } from 'node:fs'
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions'
import { reorder, simplify, textureCompress, weld } from '@gltf-transform/functions'
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer'
import sharp from 'sharp'

const SRC = 'assets-src/models'
const OUT = 'public/models'

/** What each model gets, beyond WebP textures. */
const MODELS = {
  // 162k triangles of uncompressed mesh: thinned to about a third, which the eye can't tell at flying distance
  'airplane-marlowby.glb': { simplify: 0.3, texture: 1024 },
  'delivery-truck.glb': { texture: 1024 },
  'wooden-box.glb': { texture: 1024 },
  'delivery-carton.glb': { texture: 1024 },
  'car-hatchback.glb': { texture: 512 },
}

await MeshoptDecoder.ready
await MeshoptEncoder.ready
await MeshoptSimplifier.ready
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder })

mkdirSync(SRC, { recursive: true })
const kb = (path) => `${Math.round(statSync(path).size / 1024)} KB`

for (const [name, opts] of Object.entries(MODELS)) {
  const original = `${SRC}/${name}`
  const target = `${OUT}/${name}`
  if (!existsSync(original)) copyFileSync(target, original)
  const doc = await io.read(original)
  const steps = []
  if (opts.simplify) steps.push(weld(), simplify({ simplifier: MeshoptSimplifier, ratio: opts.simplify, error: 0.0015, lockBorder: true }))
  steps.push(
    textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [opts.texture, opts.texture], quality: 82 }),
    reorder({ encoder: MeshoptEncoder }),
  )
  await doc.transform(...steps)
  doc
    .createExtension(EXTMeshoptCompression)
    .setRequired(true)
    .setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.FILTER })
  await io.write(target, doc)
  console.log(`${name}: ${kb(original)} -> ${kb(target)}`)
}
