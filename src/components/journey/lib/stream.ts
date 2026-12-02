/* The city pouring into the box: streaks of its light that arc through the air and drop in under the lid. */
import {
  AdditiveBlending, BufferAttribute, BufferGeometry, Color, Group, Points, PointsMaterial, Sprite, SpriteMaterial, Vector3,
  type Camera,
} from 'three'
import { softDot } from './textures'
import { rng } from './util'

const STREAKS = 190
const TAIL = 22

export function cityStream() {
  const r = rng(404)
  const tints = ['#ffd27a', '#ffd27a', '#ffe9c2', '#ff8f6b', '#6fe3d2'].map((c) => new Color(c))
  // where each streak sets off, measured from the camera, spread right across the skyline
  const seeds = Array.from({ length: STREAKS }, () => ({
    from: new Vector3(-13 + r() * 28, -7.5 + r() * 9, -34 + r() * 19),
    lift: 2.4 + r() * 2.6,
    sway: (r() - 0.5) * 3.4,
    aim: new Vector3((r() - 0.5) * 0.9, 0, (r() - 0.5) * 0.5),
    phase: r(),
    pace: 0.24 + r() * 0.22,
    tint: tints[Math.floor(r() * tints.length)],
  }))
  const at = new BufferAttribute(new Float32Array(STREAKS * TAIL * 3), 3)
  const glowing = new BufferAttribute(new Float32Array(STREAKS * TAIL * 3), 3)
  const geometry = new BufferGeometry().setAttribute('position', at).setAttribute('color', glowing)
  const dot = softDot()
  const common = { map: dot, transparent: true, depthWrite: false, depthTest: false, blending: AdditiveBlending, fog: false }
  const points = new Points(geometry, new PointsMaterial({ ...common, size: 0.25, vertexColors: true, opacity: 0.8 }))
  points.frustumCulled = false
  const mouth = new Sprite(new SpriteMaterial({ ...common, color: '#ffc468' }))
  const group = new Group()
  group.add(points, mouth)
  group.visible = false
  group.matrixAutoUpdate = true
  const mid = new Vector3()
  const end = new Vector3()

  /** `target` is the mouth of the box, measured from the camera. `amount` runs 0 to 1. */
  function update(amount: number, target: Vector3, time: number, camera: Camera) {
    group.visible = amount > 0.01
    if (!group.visible) return
    group.position.copy(camera.position)
    group.quaternion.copy(camera.quaternion)
    seeds.forEach((s, i) => {
      const head = (time * s.pace + s.phase) % 1
      // more streaks join as the pour builds
      const joined = Math.min(1, Math.max(0, (amount * 1.25 - s.phase) * 4))
      end.copy(target).add(s.aim)
      mid.set((s.from.x + end.x) / 2 + s.sway, end.y + s.lift, (s.from.z + end.z) / 2)
      for (let k = 0; k < TAIL; k++) {
        const u = Math.max(0, head - k * 0.0052)
        const t = u * u * (1.6 - 0.6 * u) // gathering speed as it is drawn in
        const a = (1 - t) * (1 - t)
        const b = 2 * (1 - t) * t
        const c = t * t
        const n = i * TAIL + k
        at.setXYZ(n, s.from.x * a + mid.x * b + end.x * c, s.from.y * a + mid.y * b + end.y * c, s.from.z * a + mid.z * b + end.z * c)
        const fade = Math.min(1, u * 7) * Math.min(1, (1 - u) * 14) * (1 - k / TAIL) ** 1.5 * joined * amount * 1.25
        glowing.setXYZ(n, s.tint.r * fade, s.tint.g * fade, s.tint.b * fade)
      }
    })
    at.needsUpdate = true
    glowing.needsUpdate = true
    mouth.position.copy(target)
    mouth.scale.setScalar(2.3 + Math.sin(time * 7) * 0.12)
    mouth.material.opacity = amount * 0.5
  }

  return { object: group, update }
}
