/// <reference lib="webworker" />
/* Works out the city's sun-and-sky map off the main thread. See field.ts for what the four channels mean. */
import { DataUtils } from 'three'

type Job = { roofs: Float32Array; x0: number; z0: number; cell: number; wide: number; deep: number; light: [number, number, number] }

self.onmessage = (e: MessageEvent<Job>) => {
  const { roofs, x0: X0, z0: Z0, cell: CELL, wide: WIDE, deep: DEEP, light } = e.data
  const height = new Float32Array(WIDE * DEEP)
  for (let t = 0; t < roofs.length; t += 9) {
    const ax = (roofs[t] - X0) / CELL
    const az = (roofs[t + 2] - Z0) / CELL
    const bx = (roofs[t + 3] - X0) / CELL
    const bz = (roofs[t + 5] - Z0) / CELL
    const cx = (roofs[t + 6] - X0) / CELL
    const cz = (roofs[t + 8] - Z0) / CELL
    const top = Math.max(roofs[t + 1], roofs[t + 4], roofs[t + 7])
    const area = (bx - ax) * (cz - az) - (bz - az) * (cx - ax)
    if (Math.abs(area) < 1e-6) continue
    const flip = area > 0 ? 1 : -1
    const left = Math.max(1, Math.floor(Math.min(ax, bx, cx)))
    const right = Math.min(WIDE - 2, Math.ceil(Math.max(ax, bx, cx)))
    const from = Math.max(1, Math.floor(Math.min(az, bz, cz)))
    const to = Math.min(DEEP - 2, Math.ceil(Math.max(az, bz, cz)))
    for (let z = from; z <= to; z++)
      for (let x = left; x <= right; x++) {
        const px = x + 0.5
        const pz = z + 0.5
        if (((bx - ax) * (pz - az) - (bz - az) * (px - ax)) * flip < -0.35) continue
        if (((cx - bx) * (pz - bz) - (cz - bz) * (px - bx)) * flip < -0.35) continue
        if (((ax - cx) * (pz - cz) - (az - cz) * (px - cx)) * flip < -0.35) continue
        const i = z * WIDE + x
        if (top > height[i]) height[i] = top
      }
  }

  // sweep away from the sun, carrying the edge of each shadow down as it goes
  const flat = Math.hypot(light[0], light[2])
  const sx = light[0] / flat
  const sz = light[2] / flat
  const fall = light[1] / flat
  const shade = new Float32Array(WIDE * DEEP)
  const alongX = Math.abs(sx) >= Math.abs(sz)
  const major = alongX ? WIDE : DEEP
  const minor = alongX ? DEEP : WIDE
  const toward = (alongX ? sx : sz) > 0 ? 1 : -1
  const lean = (alongX ? sz : sx) / Math.abs(alongX ? sx : sz)
  const drop = (fall * CELL) / Math.abs(alongX ? sx : sz)
  const index = (a: number, b: number) => (alongX ? b * WIDE + a : a * WIDE + b)
  for (let n = 1; n < major; n++) {
    const a = toward > 0 ? major - 1 - n : n
    for (let b = 0; b < minor; b++) {
      const from = b + lean
      const low = Math.floor(from)
      if (low < 0 || low >= minor - 1) continue
      const f = from - low
      const i = index(a + toward, low)
      const j = index(a + toward, low + 1)
      const carried = Math.max(shade[i], height[i]) * (1 - f) + Math.max(shade[j], height[j]) * f
      shade[index(a, b)] = Math.max(0, carried - drop)
    }
  }

  /** A box blur, run along the rows and then down the columns. */
  const blur = (source: Float32Array, reach: number) => {
    const across = new Float32Array(source.length)
    const out = new Float32Array(source.length)
    const span = reach * 2 + 1
    const pass = (from: Float32Array, to: Float32Array, lines: number, length: number, step: number, skip: number) => {
      for (let l = 0; l < lines; l++) {
        const start = l * skip
        let sum = 0
        for (let k = -reach; k <= reach; k++) sum += from[start + Math.min(length - 1, Math.max(0, k)) * step]
        for (let k = 0; k < length; k++) {
          to[start + k * step] = sum / span
          sum += from[start + Math.min(length - 1, k + reach + 1) * step] - from[start + Math.max(0, k - reach) * step]
        }
      }
    }
    pass(source, across, DEEP, WIDE, 1, WIDE)
    pass(across, out, WIDE, DEEP, WIDE, 1)
    return out
  }

  const near = blur(height, 4)
  const far = blur(height, 18)
  const data = new Uint16Array(WIDE * DEEP * 4)
  for (let i = 0; i < height.length; i++) {
    data[i * 4] = DataUtils.toHalfFloat(shade[i])
    data[i * 4 + 1] = DataUtils.toHalfFloat(near[i])
    data[i * 4 + 2] = DataUtils.toHalfFloat(far[i])
    data[i * 4 + 3] = DataUtils.toHalfFloat(height[i])
  }
  ;(self as unknown as Worker).postMessage(data, [data.buffer])
}
