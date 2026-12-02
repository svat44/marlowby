/*
 * The jump from the city to the sky: billows pop up one after another, from the edges of the frame to
 * the middle, until they fill it. Then they rush past the camera and open on the next scene.
 * Everything follows the scroll, so it plays backwards just as well.
 */
import { Group, MathUtils, Sprite, SpriteMaterial, type PerspectiveCamera } from 'three'
import { T } from '../data'
import { cumulus } from './textures'
import { rng, seg } from './util'

const AHEAD = 6
const COLS = 7
const ROWS = 5

/** Past its size and back again, the way something springs into place. */
const springOut = (k: number) => (k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.6 * (k - 1) ** 3 + 1.6 * (k - 1) ** 2)

export function cloudPop() {
  const r = rng(731)
  const group = new Group()
  group.visible = false
  const puffs: { sprite: Sprite; x: number; y: number; when: number; size: number; depth: number; bob: number }[] = []
  for (let row = 0; row < ROWS; row++)
    for (let col = 0; col < COLS; col++) {
      // spread over the frame, from -1 to 1 each way, with a little disorder
      const x = (col / (COLS - 1)) * 2 - 1 + (r() - 0.5) * 0.24
      const y = (row / (ROWS - 1)) * 2 - 1 + (r() - 0.5) * 0.26
      const reach = Math.min(1, Math.hypot(x, y) / 1.35)
      const material = new SpriteMaterial({
        map: cumulus(1 + ((row * COLS + col) % 5)),
        transparent: true,
        depthTest: false,
        depthWrite: false,
        fog: false,
        rotation: (r() - 0.5) * 0.22,
      })
      const sprite = new Sprite(material)
      sprite.renderOrder = 50 + Math.round((1 - reach) * 20) + (col % 3)
      sprite.frustumCulled = false
      group.add(sprite)
      puffs.push({ sprite, x, y, when: (1 - reach) * 0.62 + r() * 0.14, size: 0.82 + r() * 0.4, depth: (r() - 0.5) * 0.7, bob: r() * 6 })
    }

  /** Call every frame. Returns how much of the frame is covered, 0 to 1. */
  function update(p: number, time: number, camera: PerspectiveCamera) {
    const arriving = MathUtils.clamp((p - (T.explainEnd - 0.052)) / 0.05, 0, 1)
    const leaving = seg(p, T.explainEnd + 0.003, T.explainEnd + 0.052)
    group.visible = arriving > 0 && leaving < 1
    if (!group.visible) return 0
    group.position.copy(camera.position)
    group.quaternion.copy(camera.quaternion)
    const high = Math.tan(MathUtils.degToRad(camera.fov / 2)) * AHEAD
    const wide = high * camera.aspect
    const base = Math.max(high, wide * 0.72) * 0.9
    for (const puff of puffs) {
      const k = MathUtils.clamp((arriving - puff.when) / 0.26, 0, 1)
      const grown = springOut(k)
      // as we fly through, they swing out to the sides and swell past the lens
      const rush = leaving * leaving
      const out = 1 + rush * 2.4
      puff.sprite.visible = grown > 0.01
      puff.sprite.position.set(
        puff.x * wide * out,
        puff.y * high * out + Math.sin(time * 0.9 + puff.bob) * 0.04,
        -AHEAD + puff.depth + rush * 2.2,
      )
      const size = base * puff.size * grown * (1 + arriving * 0.12 + rush * 0.9)
      puff.sprite.scale.set(size * 1.3, size, 1)
      puff.sprite.material.opacity = Math.min(1, k * 3) * (1 - seg(leaving, 0.25, 1))
    }
    return seg(arriving, 0.55, 1) * (1 - leaving)
  }

  return { object: group, update }
}
